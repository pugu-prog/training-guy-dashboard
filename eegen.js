/* Eege Trainingen (aus dem Guy senger App) op „Heute“, „Woche“ an am Archiv. Just uweisen – geännert gëtt nëmmen an der App.
   Liest data/eegen.json (Workflow `eegen.yml` am Repo training-fit) an den Dag-Raster; de Plang selwer bleift onverännert.
   Dobäigesat Elementer hunn eege Klassen („eg-…“, keng `day`/`desc`/`type` op Plang-Kaarten), domat Sync, Wochewiessel,
   app.js a verlauf.js se net liesen. Texter ginn nëmmen iwwer textContent agesat. */
(function () {
  if (window.ReactNativeWebView) return; // an der App weist d'App se selwer (mat „Änneren“)
  var list = [], week = null, observer = null;
  var DAYS = ['So', 'Mé', 'Dë', 'Më', 'Do', 'Fr', 'Sa'];
  var LONG = ['Sonndeg', 'Méindeg', 'Dënschdeg', 'Mëttwoch', 'Donneschdeg', 'Freideg', 'Samschdeg'];
  var MON = ['Jan.', 'Feb.', 'Mäerz', 'Abr.', 'Mee', 'Juni', 'Juli', 'Aug.', 'Sep.', 'Okt.', 'Nov.', 'Dez.'];
  var MONTHS = ['Januar', 'Februar', 'Mäerz', 'Abrëll', 'Mee', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  var CSS = { 'Laafen': 'laaf', 'Vëlo': 'velo', 'Schwammen': 'schwamm', 'Kraft': 'kraft' };
  function all(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function ymd(d) { return d.getFullYear() + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2); }
  function date(s) { return new Date(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6, 8), 12); }
  function longLabel(s) { var d = date(s); return LONG[d.getDay()] + ' · ' + d.getDate() + '. ' + MON[d.getMonth()]; }
  function label(s) { var d = date(s); return DAYS[d.getDay()] + ' ' + d.getDate() + '.' + (d.getMonth() + 1) + '.'; }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    e.className = cls;
    if (text) e.textContent = text;
    return e;
  }
  function origin(t) { return t.movedFrom ? 'Eegen · verréckelt vu ' + label(t.movedFrom) : 'Eegen'; }
  /** „45 min“ net duebel weisen, wann d'Notiz et scho seet. */
  function text(t) {
    var min = t.minutes ? t.minutes + ' min' : '';
    if (!t.note) return min || t.sport;
    return min && t.note.indexOf(min) < 0 ? min + ' · ' + t.note : t.note;
  }
  function bigCard(t) {
    var card = el('div', 'eg card hd'), top = el('div', 'hd-top');
    top.appendChild(el('span', 'hd-day', longLabel(t.date)));
    top.appendChild(el('span', 'type type-' + (CSS[t.sport] || 'rescht'), t.sport));
    card.appendChild(top);
    card.appendChild(el('div', 'hd-desc eg-desc', text(t)));
    card.appendChild(el('div', 'eg-from', origin(t)));
    return card;
  }
  function entry(t, withDate) {
    var b = el('div', 'eg-entry eg-' + (CSS[t.sport] || 'aner'));
    b.appendChild(el('span', 'eg-top', (withDate ? label(t.date) + ' · ' : '') + t.sport));
    b.appendChild(el('span', 'eg-note', text(t)));
    b.appendChild(el('span', 'eg-tag', origin(t)));
    return b;
  }
  function moved(day) {
    return list.filter(function (t) { return t.movedFrom === day; })
      .map(function (t) { return el('p', 'eg-moved', 'Verréckelt op ' + label(t.date)); });
  }
  /** Plang- an eegen Elementer an d'Dag-Kaart. */
  function fill(card, day) {
    var box = el('div', 'eg');
    moved(day).forEach(function (m) { box.appendChild(m); });
    list.filter(function (t) { return t.date === day; }).forEach(function (t) { box.appendChild(entry(t)); });
    if (box.firstChild) card.appendChild(box);
  }
  /** Nëmmen ee Feld fir haut: eegen Trainingen (a „Verréckelt op“) kommen an d'Kaart vun haut. */
  function intoToday(card, today) {
    var box = el('div', 'eg'), mine = list.filter(function (t) { return t.date === today; });
    moved(today).forEach(function (m) { box.appendChild(m); });
    mine.forEach(function (t) { box.appendChild(entry(t)); });
    if (!box.firstChild) return;
    var type = card.querySelector('.hd-top .type'), desc = card.querySelector('.hd-desc');
    // Op engem oppenen Dag ersetzt dat eegent Training „Oppen – vun Dag zu Dag“.
    if (mine.length && type && type.textContent.trim() === 'Oppen') {
      type.classList.add('eg-hide');
      if (desc) desc.classList.add('eg-hide');
    }
    card.insertBefore(box, desc ? desc.nextSibling : null);
  }
  /** „26. Oktober - 1. November 2026“ → Méindeg vun där Woch. */
  function startOf(txt) {
    var m = /(\d+)\.\s*(?:([A-Za-zÄäËëÖöÜü]+)\s*)?-\s*(\d+)\.\s*([A-Za-zÄäËëÖöÜü]+)\s+(\d{4})/.exec(txt);
    if (!m) return null;
    var em = MONTHS.indexOf(m[4]), sm = m[2] ? MONTHS.indexOf(m[2]) : em;
    if (em < 0 || sm < 0) return null;
    return new Date(+m[5] - (sm > em ? 1 : 0), sm, +m[1], 12);
  }
  function draw() {
    if (observer) observer.disconnect();
    all('.eg').forEach(function (x) { x.remove(); });
    all('.eg-hide').forEach(function (x) { x.classList.remove('eg-hide'); });
    var today = ymd(new Date()), days = (week && week.days) || [];
    var byDate = function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; };
    var heute = document.getElementById('heute');
    if (heute && heute.firstChild) {
      var first = heute.querySelector('.card.hd'), ref = first ? first.nextSibling : null;
      var add = function (node) { heute.insertBefore(node, ref); };
      if (first) intoToday(first, today);
      // Méi spéit Deeg kréien hiert eegent Feld.
      list.filter(function (t) { return t.date > today || (!first && t.date === today); }).sort(byDate)
        .forEach(function (t) { add(bigCard(t)); });
    }
    all('#tab-woche .days > .day').forEach(function (card, i) { if (days[i]) fill(card, days[i].date); });
    // Eegen Trainingen no der oppener Woch (z. B. wann nach kee neie Plang do ass).
    var grid = document.querySelector('#tab-woche .days');
    var later = days.length === 7 ? list.filter(function (t) { return t.date > days[6].date; }).sort(byDate) : [];
    if (grid && later.length) {
      var box = el('div', 'eg eg-later');
      box.appendChild(el('p', 'eg-head', 'Eegen Trainingen no dëser Woch'));
      later.forEach(function (t) { box.appendChild(entry(t, true)); });
      grid.parentNode.insertBefore(box, grid.nextSibling);
    }
    // Ofgeschloss Wochen am Archiv
    all('#tab-verlauf details.week').forEach(function (d) {
      var s = d.querySelector(':scope > summary'), start = s && startOf(s.textContent);
      if (!start) return;
      all('.days > .day', d).forEach(function (card) {
        var name = card.querySelector('.day-name'), wd = name ? LONG.indexOf(name.textContent.trim()) : -1;
        if (wd < 0) return;
        fill(card, ymd(new Date(start.getFullYear(), start.getMonth(), start.getDate() + (wd + 6) % 7, 12)));
      });
    });
    // app.js baut „Heute“ méi spéit nach eemol nei op: dann erëm dobäisetzen.
    if (heute) {
      observer = observer || new MutationObserver(draw);
      observer.observe(heute, { childList: true });
    }
  }
  function getJson(u) {
    return fetch(u + '?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }
  Promise.all([getJson('data/eegen.json'), getJson('data/current-week.json')]).then(function (r) {
    list = Array.isArray(r[0]) ? r[0] : [];
    week = r[1];
    if (list.length) draw();
  });
})();
