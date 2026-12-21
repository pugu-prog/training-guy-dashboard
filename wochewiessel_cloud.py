#!/usr/bin/env python3
"""Wochewiessel an der Cloud (GitHub Actions), ouni Mac.

Gëtt vun .github/workflows/wochewiessel.yml gestart (Push vun engem Plang an
plang/, Reserv-Cron, oder vun Hand). Mécht dat selwecht wéi de Mac-Skript
wochewiessel.py: al Woch ofschléissen (Archiv, WEEK_HISTORY, Baselines), nei Woch
bauen (aus dem Plang oder als oppe Woch), data/current-week.json, training.ics.

Reegelen (vum Mac-Skript iwwerholl):
- Eng nei Woch gëtt NËMME gebaut, wann déi aktuell Woch eriwwer ass (haut > Sonndeg).
- Den Datum vum PDF entscheet iwwer d'Woch: Erstellungsdatum Freideg-Sonndeg =
  nächst Woch, Méindeg-Donneschdeg = déi Woch.
- Plang fir déi lafend Woch: Dag-Kaarten ersat, Resultater bleiwen.
- Net erkannte Dag oder ongëltege Plang: Feeler, näischt gëtt geännert.
"""
import argparse
import datetime as dt
import json
import os
import re
import subprocess
import sys

REPO = os.environ.get("REPO_ROOT", os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault("REPO_ROOT", REPO)
sys.path.insert(0, REPO)
import sync_results as sr  # noqa: E402

DAYS = sr.WEEKDAY_ORDER
MONTHS = ["Januar", "Februar", "Mäerz", "Abrëll", "Mee", "Juni", "Juli",
          "August", "September", "Oktober", "November", "Dezember"]
TYPE_LABEL = {"laaf": "Laafen", "velo": "Vëlo", "schwamm": "Schwammen",
              "kraft": "Kraft", "rescht": "Rescht"}
OPEN_DESC = "Gëtt vun Dag zu Dag decidéiert"
FILES = ("index.html", "trainer.html")


class PlanError(Exception):
    pass


# ---------- Plang liesen ----------

DAY_TOKEN = re.compile(
    r"\b(m[eé]+i?nd(?:es|eg)|d[eë]+nsch?d(?:es|eg)|m[eë]+ttwoch[s]?|donn?esch?d(?:es|eg)|"
    r"frei?d(?:es|eg)|sam[s]?c?h?d(?:es|eg)|sonnd(?:es|eg))\b", re.I)


def token_to_day(tok):
    t = tok.lower()
    if t.startswith("m") and ("nd" in t[:6]):
        return DAYS[0]
    if t.startswith("d") and "ns" in t[:5]:
        return DAYS[1]
    if t.startswith("m") and "tt" in t[:5]:
        return DAYS[2]
    if t.startswith("donn"):
        return DAYS[3]
    if t.startswith("frei"):
        return DAYS[4]
    if t.startswith("sam"):
        return DAYS[5]
    if t.startswith("sonn"):
        return DAYS[6]
    return None


def read_plan_text(path):
    """.txt: optional 1. Zeil "Erstellt: JJJJ-MM-TT" (Datum vum Drive-Upload)."""
    if path.lower().endswith(".pdf"):
        from pypdf import PdfReader
        r = PdfReader(path)
        return "\n".join((p.extract_text() or "") for p in r.pages)
    with open(path, encoding="utf-8") as f:
        return f.read()


def txt_created(path):
    if path.lower().endswith(".txt"):
        with open(path, encoding="utf-8") as f:
            m = re.match(r"\s*Erstellt:\s*(\d{4}-\d{2}-\d{2})", f.readline())
        if m:
            return dt.date.fromisoformat(m.group(1))
    return None


def pdf_created(path):
    """Erstellungsdatum aus de PDF-Metadaten, soss Datum vum leschte Git-Commit."""
    d0 = txt_created(path)
    if d0:
        return d0
    if path.lower().endswith(".pdf"):
        try:
            from pypdf import PdfReader
            d = PdfReader(path).metadata.creation_date
            if d:
                return d.date()
        except Exception:
            pass
    try:
        out = subprocess.run(["git", "log", "-1", "--format=%cs", "--", path],
                             cwd=REPO, capture_output=True, text=True).stdout.strip()
        if out:
            return dt.date.fromisoformat(out)
    except Exception:
        pass
    return dt.date.fromtimestamp(os.path.getmtime(path))


def plan_monday(created):
    """Freideg-Sonndeg = nächst Woch, Méindeg-Donneschdeg = dës Woch."""
    monday = created - dt.timedelta(days=created.weekday())
    return monday + dt.timedelta(days=7) if created.weekday() >= 4 else monday


def split_lines(seg):
    seg = seg.replace("\\!", "!").replace("\r", "")
    seg = re.sub(r"[ \t]+", " ", seg).strip()
    if "\n" not in seg:
        pts = list(re.finditer(r"\s(?=\d+\s?x\s?\d|\d+\s?m\b|\d+\s?km\b)", seg))
        if len(pts) >= 3:
            seg = re.sub(r"\s(?=\d+\s?x\s?\d|\d+\s?m\b|\d+\s?km\b)", "\n", seg)
        seg = re.sub(r"\s(?=(Mobility|Mobilitéit|Stabi)\b)", "\n\n", seg)
    lines = [l.strip() for l in seg.split("\n")]
    out = []
    for l in lines:
        if l == "" and (not out or out[-1] == ""):
            continue
        out.append(l)
    while out and out[-1] == "":
        out.pop()
    return "\n".join(out)


def classify(desc):
    lines = [l for l in desc.split("\n") if l.strip()]
    first = lines[0].lower() if lines else ""
    for text in (first, desc.lower()):
        if re.fullmatch(r"\W*(cong[eé]|rescht|off|frei|pause)\W*", text.strip()):
            return "rescht"
        if re.search(r"swim|schw[aë]mm", text):
            return "schwamm"
        if re.search(r"bike|v[eë]lo|\brad\b|\bride\b|cycling", text):
            return "velo"
        if re.search(r"jog|\brun|laaf|lauf|\d\s?km\b|\d\s?m\b|strides|interval", text):
            return "laaf"
        if re.search(r"kraft|strength|gym|stabi", text):
            return "kraft"
    raise PlanError("Net erkannt: " + repr(desc[:80]))


def is_main(typ, desc):
    if typ != "laaf":
        return False
    for l in desc.split("\n"):
        if l.strip().startswith(("+", "oder")):
            continue
        if re.search(r"\d+\s?x\s?[\d(]", l):
            return True
    return False


def parse_plan(text):
    found = [(m.start(), m.end(), token_to_day(m.group(0))) for m in DAY_TOKEN.finditer(text)]
    # éischt Folleg Méindeg..Sonndeg a Reiefolleg
    picked, want = [], 0
    for s, e, d in found:
        if d == DAYS[want]:
            picked.append((s, e, d))
            want += 1
            if want == 7:
                break
    if want < 7:
        raise PlanError("Net all 7 Deeg am Plang fonnt (nëmmen " + str(want) + ")")
    plan = {}
    for i, (s, e, d) in enumerate(picked):
        end = picked[i + 1][0] if i + 1 < 7 else len(text)
        desc = split_lines(text[e:end])
        if not desc:
            raise PlanError("Eidele Dag: " + d)
        if re.fullmatch(r"cong[eé]\W*", desc.strip(), re.I):
            desc = "Congé"
        typ = classify(desc)
        plan[d] = {"type": typ, "desc": desc, "main": is_main(typ, desc)}
    return plan


def open_plan():
    return {d: {"type": "rescht", "desc": OPEN_DESC, "main": False, "open": True} for d in DAYS}


# ---------- HTML ----------

def esc(s):
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def day_card(day, spec, result=""):
    typ = spec["type"]
    cls = f"day {typ}" + (" main" if spec.get("main") else "")
    label = "Oppen" if spec.get("open") else TYPE_LABEL[typ]
    return (f'    <div class="{cls}">\n'
            f'      <div class="day-head"><span class="day-name">{day}</span></div>\n'
            f'      <span class="type type-{typ}">{label}</span>\n'
            f'      <div class="desc">{esc(spec["desc"])}</div>{result}</div>')


def extract_results(grid_html):
    res = {}
    for d in DAYS:
        blk = sr.find_day_block(grid_html, 0, d)
        if not blk:
            continue
        day_html = grid_html[blk[0]:blk[1]]
        parts = re.findall(r'<div class="result result-off">.*?</div>|<details class="result result-done">.*?</details>',
                           day_html, flags=re.S)
        res[d] = "".join(parts)
    return res


def build_grid(plan, results=None):
    results = results or {}
    cards = "\n".join(day_card(d, plan[d], results.get(d, "")) for d in DAYS)
    return '<div class="days" style="margin-top:16px;">\n' + cards + "\n  </div>"


def week_stats_block(html, plan):
    sess = sum(1 for d in DAYS if plan[d]["type"] != "rescht")
    laaf = sum(1 for d in DAYS if plan[d]["type"] == "laaf")
    mains = [d for d in DAYS if plan[d].get("main")]
    html = sr.replace_stat_value(html, "Sessiounen", str(sess))
    html = sr.replace_stat_value(html, "Laafdeeg", str(laaf))
    note = f'\n      <p class="note">{", ".join(mains)}</p>' if mains else ""
    html, n = re.subn(
        r'(<p class="label">Haaptsessiounen</p>\s*<p class="value">)[^<]*(</p>)(\s*<p class="note">[^<]*</p>)?',
        lambda m: m.group(1) + str(len(mains)) + m.group(2) + note, html, count=1)
    if n != 1:
        raise ValueError("Haaptsessiounen-Stat net fonnt")
    return html


def fmt_range(mon):
    sun = mon + dt.timedelta(days=6)
    if mon.month == sun.month:
        return f"{mon.day}. - {sun.day}. {MONTHS[sun.month-1]} {sun.year}"
    if mon.year == sun.year:
        return f"{mon.day}. {MONTHS[mon.month-1]} - {sun.day}. {MONTHS[sun.month-1]} {sun.year}"
    return f"{mon.day}. {MONTHS[mon.month-1]} {mon.year} - {sun.day}. {MONTHS[sun.month-1]} {sun.year}"


def km_txt(x):
    return f"{round(x, 2):g}".replace(".", ",")


def archive_entry(html, week_number, mon, stats):
    s, e = sr.get_top_grid_scope(html)
    grid = html[s:e]
    days = []
    for d in DAYS:
        blk = sr.find_day_block(grid, 0, d)
        h = re.sub(r">\s*\n\s*<", "><", grid[blk[0]:blk[1]])
        days.append("      " + h)
    parts = []
    for key, name in (("laafen_km", "Laafen"), ("velo_km", "Vëlo"), ("schwammen_km", "Schwammen")):
        if stats[key] > 0:
            parts.append(f"{km_txt(stats[key])} km {name}")
    c = f"Dës Woch: {stats['gemaach']} vun {stats['days_passed']} Sessiounen gemaach"
    if stats["ausgelooss"]:
        c += f", {stats['ausgelooss']} ausgelooss ({stats['grond'] or 'Aneren'})"
    else:
        c += ", keng ausgelooss"
    c += f". Gesamt {km_txt(stats['distanz_total'])} km"
    if parts:
        c += " (" + ", ".join(parts) + ")"
    if stats["hf_avg"] is not None:
        c += f", &#216; Häerzfrequenz {stats['hf_avg']} bpm (Moyenne vun den Sessiounen)"
    c += f", &#216; Gefill {stats['gefill_avg']}/5." if stats["gefill_avg"] is not None else ", kee Gefill ugi."
    return (
        '  <details class="week">\n'
        f'    <summary>Woch {week_number} &middot; {fmt_range(mon)} <span class="arrow">&#9656;</span></summary>\n'
        f'    <p class="week-comment">{c}</p>\n'
        '    <div class="stats-mini">\n'
        f'      <div class="stat-mini"><p class="label">Distanz</p><p class="value">{sr.fmt_1dp(stats["distanz_total"])} km</p></div>\n'
        f'      <div class="stat-mini"><p class="label">Stonnen</p><p class="value">{sr.fmt_1dp(stats["week_hours"])} h</p></div>\n'
        '    </div>\n'
        '    <div class="days">\n' + "\n".join(days) + "\n    </div>\n  </details>\n")


OLDER_HEAD = re.compile(
    r'  <details class="week" id="olderWeeks">\n    <summary>Ältere Wochen \((\d+)\) <span class="arrow">&#9656;</span></summary>\n    <div class="older-weeks">\n')


def insert_archive(html, entry):
    h2 = "<h2>Archiv</h2>\n"
    i = html.find(h2)
    if i == -1:
        raise ValueError("Archiv-Titel net fonnt")
    i += len(h2)
    html = html[:i] + entry + html[i:]
    # 4 leschten eenzel, den Rescht am Block #olderWeeks
    m = OLDER_HEAD.search(html)
    if not m:
        raise ValueError("#olderWeeks net fonnt")
    starts, pos = [], i
    while pos < m.start():
        j = html.find('  <details class="week">', pos)
        if j == -1 or j >= m.start():
            break
        starts.append(j)
        pos = sr.find_balanced(html, j + 2, "details")
    if len(starts) > 4:
        head = html[m.start():m.end()]
        count = int(m.group(1)) + 1
        head = head.replace(f"({m.group(1)})", f"({count})")
        html = html[:m.start()] + html[m.end():]
        html = html[:starts[4]] + head + html[starts[4]:]
    return html


def append_history(html, label):
    m = re.search(r"var WEEK_HISTORY = \[(.*?)\];", html, flags=re.S)
    if not m:
        raise ValueError("WEEK_HISTORY net fonnt")
    body = m.group(1).rstrip()
    new = body + f',\n    {{ label: "{label}", laafen: 0, velo: 0, schwammen: 0, stonnen: 0, total: 0 }}\n  '
    return html[:m.start(1)] + new + html[m.end(1):]


def set_header(html, week_number, mon):
    html = re.sub(r"Aktuell Woch: Woch \d+ &middot; [^<]*",
                  f"Aktuell Woch: Woch {week_number} &middot; {fmt_range(mon)}", html, count=1)
    html = re.sub(r"Trainingsprogramm Guy, Woch \d+", f"Trainingsprogramm Guy, Woch {week_number}", html, count=1)
    return html


# ---------- Kalenner ----------

def ics_escape(s):
    return s.replace("\\", "\\\\").replace(";", "\\;").replace(",", "\\,").replace("\n", "\\n")


def build_ics(week, plan):
    path = os.path.join(REPO, "training.ics")
    with open(path, encoding="utf-8") as f:
        old = f.read()
    head = old[:old.index("BEGIN:VEVENT")]
    stamp = dt.datetime.now(dt.timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    ev = []
    for i, d in enumerate(week["days"]):
        spec = plan[d["weekday"]]
        day = dt.datetime.strptime(d["date"], "%Y%m%d").date()
        nxt = (day + dt.timedelta(days=1)).strftime("%Y%m%d")
        if spec["type"] == "rescht":
            summary = spec["desc"].split("\n")[0] if not spec.get("open") else "Oppen"
        else:
            summary = TYPE_LABEL[spec["type"]]
        ev.append("BEGIN:VEVENT\n"
                  f"UID:training-{d['date']}-{i}@guy\n"
                  f"DTSTAMP:{stamp}\n"
                  f"DTSTART;VALUE=DATE:{d['date']}\n"
                  f"DTEND;VALUE=DATE:{nxt}\n"
                  f"SUMMARY:{ics_escape(summary)}\n"
                  f"DESCRIPTION:{ics_escape(spec['desc'])}\n"
                  "END:VEVENT\n")
    return head + "".join(ev) + "END:VCALENDAR\n"


# ---------- Orchestratioun ----------

def read(name):
    with open(os.path.join(REPO, name), encoding="utf-8") as f:
        return f.read()


def write(name, content):
    with open(os.path.join(REPO, name), "w", encoding="utf-8") as f:
        f.write(content)


def load_week():
    return json.loads(read("data/current-week.json"))


def week_monday(week):
    return dt.datetime.strptime(week["days"][0]["date"], "%Y%m%d").date()


def days_for(mon):
    return [{"weekday": DAYS[i], "date": (mon + dt.timedelta(days=i)).strftime("%Y%m%d")} for i in range(7)]


def finalize_stats(week, offline):
    """Rechent déi exakt Totale vun der ofzeschléissender Woch aus Jotform."""
    if offline:
        _, stats = sr.build_day_blocks({}, week)
        return {}, stats
    valid = {d["date"] for d in week["days"]}
    parsed = sr.drop_duplicate_fit_entries([sr.parse_submission(s) for s in sr.fetch_submissions()])
    by_date = sr.group_by_date(parsed, valid)
    return sr.build_day_blocks(by_date, week)


def advance(week, plan, offline):
    """Schléisst `week` of an baut déi nächst Woch (plan). Gitt (nei_week, htmls, ics) zréck."""
    old_n = week["week_number"]
    mon = week_monday(week)
    results, stats = finalize_stats(week, offline)
    base_h = week["hours_baseline"]
    base_km = week.get("km_baseline", 0.0)
    act = week.get("activity_baselines", {})
    new_week = {
        "week_number": old_n + 1,
        "week_label": f"Woch {old_n + 1}",
        "days": days_for(mon + dt.timedelta(days=7)),
        "hours_baseline": round(base_h + stats["week_hours"], 6),
        "km_baseline": round(base_km + stats["distanz_total"], 6),
        "activity_baselines": {
            k: {"km": round(act.get(k, {}).get("km", 0.0) + stats["activity_km"].get(k, 0.0), 6),
                "hours": round(act.get(k, {}).get("hours", 0.0) + stats["activity_hours"].get(k, 0.0), 6)}
            for k in ("velo", "laafen", "kraft", "schwammen")},
        "open": bool(plan[DAYS[0]].get("open")),
    }
    out = {}
    for name in FILES:
        html = read(name)
        if not offline:
            html = sr.apply_all(html, results, stats, week, base_h, base_km, act)   # al Woch definitiv
        entry = archive_entry(html, old_n, mon, stats)
        html = insert_archive(html, entry)
        html = append_history(html, new_week["week_label"])
        html = set_header(html, new_week["week_number"], week_monday(new_week))
        s, e = sr.get_top_grid_scope(html)
        html = html[:s] + build_grid(plan) + html[e:]
        html = week_stats_block(html, plan)
        _, zero = sr.build_day_blocks({}, new_week)
        html = sr.apply_all(html, {}, zero, new_week, new_week["hours_baseline"], new_week["km_baseline"],
                            new_week["activity_baselines"])
        html = sr.replace_stat_value(html, "&#216; Häerzfrequenz", "&ndash;", "")
        html = sr.replace_stat_value(html, "&#216; Gefill", "&ndash;")
        out[name] = html
    return new_week, out


def replace_plan(week, plan):
    """Plang fir déi lafend Woch: Dag-Kaarten ersat, Resultater bleiwen."""
    out = {}
    for name in FILES:
        html = read(name)
        s, e = sr.get_top_grid_scope(html)
        res = extract_results(html[s:e])
        html = html[:s] + build_grid(plan, res) + html[e:]
        out[name] = week_stats_block(html, plan)
    new_week = dict(week)
    new_week["open"] = bool(plan[DAYS[0]].get("open"))
    return new_week, out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--plan", help="Plang-Datei (.pdf oder .txt), meeschtens déi lescht an plang/")
    ap.add_argument("--created", help="Erstellungsdatum vum Plang YYYY-MM-DD (iwwerschreift Metadaten)")
    ap.add_argument("--today", help="Haut YYYY-MM-DD (fir Tester)")
    ap.add_argument("--apply-same-week", action="store_true",
                    help="Plang fir déi lafend Woch dierf d'Dag-Kaarten iwwerschreiwen (nëmmen bei neiem Upload)")
    ap.add_argument("--offline", action="store_true", help="ouni Jotform (nëmmen Tester)")
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()

    if a.today:
        today = dt.date.fromisoformat(a.today)
    else:
        try:
            from zoneinfo import ZoneInfo
            today = dt.datetime.now(ZoneInfo("Europe/Luxembourg")).date()
        except Exception:
            today = dt.date.today()

    week = load_week()
    plan, target = None, None
    if a.plan:
        plan = parse_plan(read_plan_text(a.plan))
        created = dt.date.fromisoformat(a.created) if a.created else pdf_created(a.plan)
        target = plan_monday(created)
        print(f"Plang {a.plan}: erstallt {created}, fir Woch ab {target}")

    cur = week_monday(week)
    changed = False
    msgs = []

    used_plan = False

    # 1) Eriwwer? -> nei Woch(en) bauen
    while today > cur + dt.timedelta(days=6):
        nxt = cur + dt.timedelta(days=7)
        with_plan = plan is not None and target == nxt
        use = plan if with_plan else open_plan()
        week, files_new = advance(week, use, a.offline)
        used_plan = used_plan or with_plan
        if not a.dry_run:
            for n, h in files_new.items():
                write(n, h)
            write("data/current-week.json", json.dumps(week, ensure_ascii=False, indent=2) + "\n")
            write("training.ics", build_ics(week, use))
        cur = week_monday(week)
        msgs.append(f"Woch {week['week_number']}: " + ("aus Plang" if with_plan else "oppe Woch"))
        changed = True

    # 2) Plang fir déi lafend Woch (ersat d'Dag-Kaarten, Resultater bleiwen)
    if plan is not None and not used_plan:
        if target == cur and (a.apply_same_week or week.get("open")):
            week, files = replace_plan(week, plan)
            if not a.dry_run:
                for n, h in files.items():
                    write(n, h)
                write("data/current-week.json", json.dumps(week, ensure_ascii=False, indent=2) + "\n")
                write("training.ics", build_ics(week, plan))
            msgs.append(f"Woch {week['week_number']}: Plang ersat")
            changed = True
        elif target > cur:
            print(f"Plang fir {target} ass fréi, waarden bis d'Woch eriwwer ass.")
        elif target < cur:
            print(f"Plang fir {target} ass méi al wéi déi aktuell Woch, iwwersprong.")

    if not changed:
        print("Näischt ze dinn.")
        return 0
    print("; ".join(msgs))
    if not a.dry_run:
        with open(os.path.join(REPO, ".wochewiessel-msg"), "w", encoding="utf-8") as f:
            f.write("; ".join(msgs))
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except PlanError as e:
        print(f"FEELER (Plang): {e}", file=sys.stderr)
        sys.exit(2)
