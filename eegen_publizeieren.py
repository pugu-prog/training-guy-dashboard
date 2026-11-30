"""Schreift déi eege Trainingen aus der App (privat) als ëffentlech data/eegen.json.

Gëtt vum Workflow `eegen.yml` am Repo training-fit gestart:
    python eegen_publizeieren.py app/eegen-trainingen.json dash/data/eegen.json
Veröffentlecht ginn NËMMEN date, sport, minutes, note, movedFrom. Alles anescht (och d'id) bleift ewech.
Ass d'Quell keng Lëscht, brécht d'Script of an d'Zil bleift wéi et war.
"""
import datetime, json, sys

SPORTS = ("Laafen", "Vëlo", "Schwammen", "Kraft", "Aner")


def day(v):
    if not isinstance(v, str) or len(v) != 8 or not v.isdigit():
        return None
    try:
        datetime.datetime.strptime(v, "%Y%m%d")
    except ValueError:
        return None
    return v


def public(source):
    if not isinstance(source, list):
        raise ValueError("Quell ass keng Lëscht")
    out = []
    for t in source:
        if not isinstance(t, dict) or not day(t.get("date")) or t.get("sport") not in SPORTS:
            continue
        m = t.get("minutes")
        note = t.get("note")
        e = {"date": t["date"], "sport": t["sport"],
             "minutes": m if type(m) is int and 0 < m < 10000 else None,
             "note": note.strip()[:500] if isinstance(note, str) else ""}
        if day(t.get("movedFrom")):
            e["movedFrom"] = t["movedFrom"]
        out.append(e)
    return sorted(out, key=lambda e: (e["date"], e["sport"], e["note"]))


if __name__ == "__main__":
    src, dst = sys.argv[1], sys.argv[2]
    with open(src, encoding="utf-8") as fh:
        result = public(json.load(fh))
    with open(dst, "w", encoding="utf-8") as fh:
        json.dump(result, fh, ensure_ascii=False, indent=2)
        fh.write("\n")
    print(f"{len(result)} Trainingen")
