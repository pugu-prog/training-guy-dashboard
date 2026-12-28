/* Phase 2: Tabs (Heute · Woche · Verlauf · Analyse · Material), Heute-Kaart, Wochenring, Form-Ampel, Schong.
   Liest NËMMEN den Dag-Raster vun der Säit (#tab-woche) an data/shoes.json, kee Strava, keng Gesondheetsdonnéeën im Klaren.
   Wichteg: Sync-Muster am HTML (`<div class="day `, `<span class="day-name">`) net änneren – hei nëmme gelies. */
(function () {
  var TABS = ['heute', 'woche', 'verlauf', 'analyse', 'material', 'alles'];
  var MON = ['Jan.', 'Feb.', 'Mäerz', 'Abr.', 'Mee', 'Juni', 'Juli', 'Aug.', 'Sep.', 'Okt.', 'Nov.', 'Dez.'];
  var WD = ['Sonndeg', 'Méindeg', 'Dënschdeg', 'Mëttwoch', 'Donneschdeg', 'Freideg', 'Samschdeg'];
  var SHORT = { 'Méindeg': 'Mé', 'Dënschdeg': 'Dë', 'Mëttwoch': 'Më', 'Donneschdeg': 'Do', 'Freideg': 'Fr', 'Samschdeg': 'Sa', 'Sonndeg': 'So' };
  function $(id) { return document.getElementById(id); }
  function num(v, d) { return (v == null ? '—' : v.toFixed(d).replace('.', ',')); }

  // ---- Tabs ----
  function cur() { var h = (location.hash || '').slice(1); if (h === 'formular') return 'material'; return TABS.indexOf(h) < 0 ? 'heute' : h; }
  function showTab() {
    var t = cur();
    TABS.forEach(function (x) { if (x !== 'analyse') document.body.classList.toggle('tab-' + x, x === t); });
    [].forEach.call(document.querySelectorAll('#bnav a'), function (a) {
      if (a.dataset.tab === t) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    if (t === 'verlauf' || t === 'alles') { var d = $('statsDetails'); if (d && !d.open) d.open = true; }
    if ((location.hash || '') === '#formular') {            // Knäppchen "Resultat / Krank agi" op Heute
      var fd = $('formDetails'); if (fd) { fd.open = true; setTimeout(function () { fd.scrollIntoView({ block: 'start' }); }, 50); }
    }   // Grafik gëtt erëscht beim Opmaachen gezeechent
  }
  window.addEventListener('hashchange', function () { showTab(); if ((location.hash || '') !== '#formular') window.scrollTo(0, 0); });
  showTab();

  // ---- Auto-Update: ass d'Säit um Server nei (z. B. vum Sync), eemol nei lueden (Home-Bildschierm-App cache't haart) ----
  (function () {
    try {
      var mine = document.lastModified, key = 'tg_reload';
      fetch(location.pathname, { method: 'HEAD', cache: 'no-store' }).then(function (r) {
        var lm = r.headers.get('last-modified'); if (!lm) return;
        if (new Date(lm).getTime() - new Date(mine).getTime() > 2000 && sessionStorage.getItem(key) !== lm) {
          sessionStorage.setItem(key, lm);
          Promise.all(['app.js', 'app.css', 'analyse.js', 'analyse.css'].map(function (f) { return fetch(f, { cache: 'reload' }); }))
            .then(function () { return fetch(location.pathname, { cache: 'reload' }); }).then(function () { location.reload(); });
        }
      }).catch(function () {});
    } catch (e) {}
  })();

  // ---- Dag-Raster liesen ----
  function cards() { return [].slice.call(document.querySelectorAll('#tab-woche .days > .day')); }
  function info(c) {
    var sum = c.querySelector('.result-done .result-summary'), off = c.querySelector('.result-off');
    var s = '';
    if (sum) { var cl = sum.cloneNode(true); [].forEach.call(cl.querySelectorAll('.chev'), function (x) { x.remove(); }); s = cl.textContent.replace(/\s+/g, ' ').replace(/^\s*✓\s*/, '').trim(); }
    // Resultat-Zeilen (am HTML mat <br> getrennt); den Dateinumm brauch „Heute“ net.
    var note = c.querySelector('.result-done .result-note'), lines = [''];
    [].forEach.call(note ? note.childNodes : [], function (n) { if (n.nodeName === 'BR') lines.push(''); else lines[lines.length - 1] += n.textContent; });
    lines = lines.map(function (l) { return l.trim(); }).filter(function (l) { return l && l.indexOf('Automatesch aus FIT') !== 0; });
    return {
      name: c.querySelector('.day-name').textContent.trim(),
      type: c.querySelector('.type') ? c.querySelector('.type').textContent.trim() : '',
      css: /\btype-(\w+)/.exec(c.querySelector('.type') ? c.querySelector('.type').className : '') ,
      desc: (c.querySelector('.desc') ? c.querySelector('.desc').textContent : '').trim(),
      done: !!sum, doneText: s, doneLines: lines,
      off: !!off, offText: off ? [].map.call(off.childNodes, function (n) { return n.textContent.trim(); }).filter(Boolean).join(' · ') : '',
      rest: c.classList.contains('rescht')
    };
  }
  function ymd(d) { return d.getFullYear() + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2); }
  function statValue(label) {
    var r = null;
    [].forEach.call(document.querySelectorAll('#tab-verlauf .stat'), function (s) {
      var l = s.querySelector('.label'); if (l && l.textContent.replace(/\s+/g, ' ').trim() === label && !r) r = s.querySelector('.value').textContent.trim();
    });
    return r;
  }
  function esc(s) { return String(s).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }

  // ---- Sportsymboler ----
  var ICONS = {
    laaf: '<circle cx="14" cy="4.5" r="1.6"/><path d="M5 17l4 1 1.5-3M14.5 21v-5l-4-3 1-5M7 12v-3l4.5-1 3 3 3 1"/>',
    velo: '<circle cx="6" cy="17" r="3.2"/><circle cx="18" cy="17" r="3.2"/><circle cx="15" cy="4.5" r="1.4"/><path d="M12 18v-4l-3-3 5-4 2 3h3"/>',
    schwamm: '<circle cx="16" cy="7" r="1.8"/><path d="M5 12l5-4 4 5M3 17c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/>',
    kraft: '<path d="M4 9v6M7 7v10M17 7v10M20 9v6M7 12h10"/>',
    rescht: '<path d="M19 14.5A8 8 0 0 1 9.5 5a8 8 0 1 0 9.5 9.5z"/>',
    race: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5v1a3 3 0 0 0 3 3M16 6h3v1a3 3 0 0 1-3 3M12 13v4M8 20h8M10 17h4"/>',
    oppen: '<path d="M6 12h.01M12 12h.01M18 12h.01"/>'
  };
  function icon(c) {
    var k = /s[yi]lvester|\brace\b|course/i.test(c.desc) ? 'race' : c.type === 'Oppen' ? 'oppen' : (c.css && ICONS[c.css[1]] ? c.css[1] : 'rescht');
    return '<svg class="sp" viewBox="0 0 24 24" aria-hidden="true">' + ICONS[k] + '</svg>';
  }
  /** Klass fir d'Faarf vun der Sportaart. */
  function sport(c) { var k = c.css && c.css[1]; return ' s-' + (k === 'laaf' || k === 'velo' || k === 'schwamm' || k === 'kraft' ? k : 'rescht'); }
  function dayDate(week, i) {
    var d = week && week.days && week.days[i] && week.days[i].date;
    return d ? new Date(+d.slice(0, 4), +d.slice(4, 6) - 1, +d.slice(6, 8), 12) : null;
  }
  /** Zuele vun der lafender Woch aus der leschter Zeil vun WEEK_HISTORY (schreift de Sync). */
  function weekTiles() {
    var row = null;
    [].forEach.call(document.scripts, function (s) {
      var m = !s.src && s.textContent.match(/\{ label: "Woch \d+"[^}]*\}/g);
      if (m) row = m[m.length - 1];
    });
    if (!row) return '';
    function val(k) { var m = new RegExp(k + ': ([\\d.]+)').exec(row); return m ? parseFloat(m[1]) : 0; }
    function km(v) { return num(v, v && v % 1 ? 1 : 0) + ' km'; }
    var min = Math.round(val('stonnen') * 60);
    var tiles = [['Laafen', km(val('laafen'))], ['Vëlo', km(val('velo'))], ['Schwammen', km(val('schwammen'))],
      ['Zäit', Math.floor(min / 60) + ':' + ('0' + (min % 60)).slice(-2)]];
    return '<div class="tiles">' + tiles.map(function (x) { return '<div><span>' + x[0] + '</span><b>' + x[1] + '</b></div>'; }).join('') + '</div>';
  }
  /** Tab „Woche“: Datum a Symbol un d'Dag-Kaarten hänken (just Uweisung, de Sync schreift um Server). */
  function decorate(cs, week, tIdx) {
    cards().forEach(function (card, i) {
      var d = dayDate(week, i), old = card.querySelector('.wk');
      if (old) old.remove();
      card.classList.toggle('wk-today', i === tIdx);
      card.classList.add(sport(cs[i]).trim());
      var w = document.createElement('span');
      w.className = 'wk';
      w.innerHTML = '<span class="wk-date">' + (SHORT[cs[i].name] || '') + (d ? '<b>' + d.getDate() + '</b>' : '') + '</span>' + icon(cs[i]);
      card.appendChild(w);
    });
  }

  // ---- Heute ----
  function render(week) {
    var root = $('heute'); if (!root) return;
    var cs = cards().map(info);
    var now = new Date(), tIdx = -1;
    if (week && week.days) week.days.forEach(function (d, i) { if (d.date === ymd(now)) tIdx = i; });
    else { cs.forEach(function (c, i) { if (c.name === WD[now.getDay()]) tIdx = i; }); }
    var html = $('formDetails') ? '<a class="hd-form" href="#formular">Resultat oder Krank / Ausgelooss aginn</a>' : '';
    if (tIdx < 0 || !cs[tIdx]) {
      html += '<div class="card hd hero"><div class="hd-top"><span class="hd-day">' + WD[now.getDay()] + ' · ' + now.getDate() + '. ' + MON[now.getMonth()] + '</span></div>' +
        '<div class="hd-desc">Haut ass kee Plang an der aktueller Woch. De Plang fir déi nei Woch kënnt, soubal de Coach en schéckt.</div></div>';
    } else {
      var c = cs[tIdx], state;
      if (c.done) state = '<div class="hd-state done">&#10003; ' + esc(c.doneText) + (c.doneLines.length ? '<small>' + c.doneLines.map(esc).join('<br>') + '</small>' : '') + '</div>';
      else if (c.off) state = '<div class="hd-state off">' + esc(c.offText) + '</div>';
      else if (c.rest) state = '<div class="hd-state rest">Rescht-Dag</div>';
      else state = '<div class="hd-state open">Nach oppen</div>';
      var nx = cs[tIdx + 1];
      html += '<div class="card hd hero' + sport(c) + '">' + icon(c) + '<div class="hd-top"><span class="hd-day">' + c.name + ' · ' + now.getDate() + '. ' + MON[now.getMonth()] + '</span>' +
        (c.type ? '<span class="type type-' + (c.css ? c.css[1] : 'rescht') + '">' + esc(c.type) + '</span>' : '') + '</div>' +
        '<div class="hd-desc">' + esc(c.desc) + '</div>' + state +
        (nx ? '<div class="hd-next">Muer: ' + esc(nx.type) + (nx.desc ? ' · ' + esc(nx.desc.split('\n')[0]) : '') + '</div>' : '') + '</div>';
    }
    // Wocheleescht (ee Feld pro Dag mam Sportsymbol) an d'Zuele vun der Woch
    var planned = cs.filter(function (c) { return !c.rest || c.done; }).length, done = cs.filter(function (c) { return c.done; }).length;
    html += '<div class="card hd"><p class="hd-title">Meng Woch · ' + done + ' vun ' + planned + ' gemaach</p><div class="strip">' +
      cs.map(function (c, i) {
        var d = dayDate(week, i), k = c.done ? ' done' : c.off ? ' off' : '';
        return '<button type="button" class="sd' + sport(c) + k + (i === tIdx ? ' today' : '') + '" data-day="' + i + '" aria-label="' + esc(c.name + ': ' + (c.desc || c.type)) + '">' +
          '<span>' + (SHORT[c.name] || c.name.slice(0, 2)) + '</span>' + (d ? '<b>' + d.getDate() + '</b>' : '') + icon(c) + '<em>' + (c.done ? '&#10003;' : c.off ? '&times;' : '') + '</em></button>';
      }).join('') + '</div></div>';
    html += weekTiles();
    html += '<div id="heuteForm"></div><div id="heuteSchong"></div>';
    root.innerHTML = html;
    decorate(cs, week, tIdx);
    [].forEach.call(root.querySelectorAll('.sd'), function (b) {
      b.onclick = function () {
        var card = cards()[+b.dataset.day];
        location.hash = 'woche';
        setTimeout(function () { card.scrollIntoView({ block: 'center' }); }, 50);
      };
    });
    formCard(); schongCard();
  }

  // ---- Form-Ampel (nëmmen wann de Schlëssel um Apparat gespäichert ass) ----
  function formCard() {
    var box = $('heuteForm');
    if (!box || !window.TrainingAnalyse) return;
    window.TrainingAnalyse.silentForm().then(function (fl) {
      if (!fl) return;
      var t = fl.tsb, lamp = t >= 0 ? 'g' : t >= -30 ? 'o' : 'r';
      var txt = t > 10 ? 'ganz frësch' : t >= -10 ? 'ausgewoge' : t >= -30 ? 'midd, awer am Opbau' : 'staark midd';
      box.innerHTML = '<div class="card hd"><p class="hd-title">Form</p><div class="form-row"><span class="lamp ' + lamp + '"></span><div><p><b>' + (t > 0 ? '+' : '') + Math.round(t) + '</b> · ' + txt +
        '</p><small>Fitness ' + Math.round(fl.ctl) + ' · Middegkeet ' + Math.round(fl.atl) + ' (Detailer ënner Analyse)</small></div></div></div>';
    });
  }

  // ---- Schong ----
  var shoeData = null;
  function barHtml(s, d) {
    var pct = Math.min(100, s.km / d.red_km * 100);
    return '<div class="bar ' + (s.state === 'ok' ? '' : s.state) + '"><i style="width:' + pct.toFixed(1) + '%"></i></div>';
  }
  function lastRun(s) { if (!s.last_run) return 'nach net gelaf (zënter Start vun der Zielung)'; var p = s.last_run.split('-'); return 'lescht Laf ' + parseInt(p[2], 10) + '. ' + MON[parseInt(p[1], 10) - 1]; }
  function tag(s, d) { return s.state === 'red' ? '<span class="shoe-tag red">Zäit fir ze tauschen (' + d.red_km + ' km)</span>' : s.state === 'warn' ? '<span class="shoe-tag warn">Bal tauschen (' + d.warn_km + ' km)</span>' : ''; }
  function shoeBlock(s, d, isCur) {
    return '<div class="card shoe"><div class="shoe-head"><b>' + esc(s.nick) + (isCur ? '<span class="shoe-cur">aktuell</span>' : '') + '</b><span>' + num(s.km, s.km < 100 ? 1 : 0) + ' km</span></div>' +
      barHtml(s, d) + '<small>' + esc(s.model) + ' · ' + lastRun(s) + '</small>' + tag(s, d) + '</div>';
  }
  function schongCard() {
    if (!shoeData) return;
    var d = shoeData, cur = d.shoes.filter(function (s) { return s.nick === d.current; })[0];
    var h = $('heuteSchong');
    if (h && cur) h.innerHTML = '<p class="hd-title" style="margin:16px 0 8px;">Aktuell Schong</p>' + shoeBlock(cur, d, false);
    var m = $('schuhe');
    if (m) m.innerHTML = d.shoes.filter(function (s) { return !s.retired; }).map(function (s) { return shoeBlock(s, d, s.nick === d.current); }).join('') +
      '<p class="empty" style="padding:0 0 8px;">Kilometer: Startwäert + FIT-Sessiounen (Schong gëtt bei all Laf gefrot). Gielen Balken ab ' + d.warn_km + ' km, roude ab ' + d.red_km + ' km.</p>';
  }
  function getJson(u) { return fetch(u + '?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }

  render(null);
  getJson('data/current-week.json').then(function (w) { if (w) render(w); });
  getJson('data/shoes.json').then(function (d) { if (d && d.shoes) { shoeData = d; schongCard(); } else { var m = $('schuhe'); if (m) m.innerHTML = '<p class="empty">Nach keng Schong-Donnéeën.</p>'; } });
})();
