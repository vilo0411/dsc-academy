/* DSC Tài Chính Số — client behaviour (demo: auth + progress are simulated in localStorage) */
(function () {
  'use strict';

  var BASE = document.body.getAttribute('data-base') || '';
  var KEY = 'dsc-academy-v1';
  var RANK = { guest: 0, free: 0, acct: 1, ekyc: 2 };
  var TIER_NAME = { guest: 'Khách', acct: 'Đã mở TK', ekyc: 'Đã eKYC' };

  // ---------- storage ----------
  function load() {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { s = null; }
    s = s || {};
    s.tier = s.tier || 'guest';
    s.done = s.done || {};
    s.quiz = s.quiz || {};
    s.certs = s.certs || {};
    s.days = s.days || [];          // ngày có học (YYYY-MM-DD)
    s.terms = s.terms || {};        // thuật ngữ đã tra
    s.explore = s.explore || {};    // {articleSlug: {chain, sim, sort}}
    s.quizFirst = s.quizFirst || {};// {articleSlug: true} đúng hết ngay lần đầu
    s.flags = s.flags || {};
    s.examPerfect = s.examPerfect || {};
    s.badges = s.badges || {};      // huy hiệu đã nhận (thành viên)
    s.pending = s.pending || {};    // huy hiệu tạm của khách
    s.guestDone = s.guestDone || {};// {module: {slug: true}} bài khách đã làm đúng quiz
    s.checkin = s.checkin || [];    // ngày đã điểm danh (YYYY-MM-DD)
    s.bonus = s.bonus || 0;         // điểm từ nhiệm vụ, rương, điểm danh
    s.spent = s.spent || 0;         // điểm đã dùng để đổi quà
    s.gifts = s.gifts || {};        // {giftId: [ngày đổi]}
    s.saved = s.saved || {};        // bài đã lưu {url: {t: tiêu đề, d: ngày}}
    s.notes = s.notes || {};        // ghi chú {url: {t: tiêu đề, x: nội dung, d: ngày}}
    s.calc = s.calc || {};          // bài tập tính toán đã giải {articleSlug#i: ngày}
    s.trivia = s.trivia || {};      // đố vui {YYYY-MM-DD: [1,0,…]}
    s.codes = s.codes || {};        // mã quà đã dùng {hash: ngày}
    s.ann = s.ann || {};            // thông báo đầu trang đã ẩn {id: true}
    s.log = s.log || [];            // lịch sử điểm [{d: ngày, n: điểm (+/−), m: nội dung}], mới nhất ở cuối
    s.events = s.events || {};      // nhiệm vụ sự kiện đã làm {id: {d, url}}
    s.mascotLessons = s.mascotLessons || {}; // completed learning challenges, never trading outcomes
    s.gameStats = s.gameStats || { dareWins: 0, weeks: {} }; // trò chơi: số lần thắng lời thách, các tuần đã chơi thử thách
    s.games = s.games || {};        // trò chơi {slug: {plays, best, all (đạt đủ mục tiêu), last (ngày nhận điểm), title (danh hiệu gần nhất), score (kỷ lục điểm), lv (cấp độ chọn), lvBest {cấp độ: mục tiêu}, seen {t: {danh hiệu đã mở}}, week {key, best, score}}}
    return s;
  }
  var S = load();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* private mode */ } }
  function isMember() { return S.tier !== 'guest'; }
  function rank() { return RANK[S.tier] || 0; }
  function doneMap(mod) { S.done[mod] = S.done[mod] || {}; return S.done[mod]; }

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function json(id) { var el = document.getElementById(id); if (!el) return null; try { return JSON.parse(el.textContent); } catch (e) { return null; } }

  // Mascot copy and art come from the same YAML used by Jinja.
  var MASCOT = json('mascot-data') || { assets: {}, dialogue: {}, tree: {} };
  function mascotCopy(key) { return MASCOT.dialogue[key] || ''; }
  function mascotArt(key, size) {
    var a = MASCOT.assets[key]; if (!a) return '';
    if (a.cell == null) return '<img src="' + BASE + '/img/mascot/' + esc(a.file) + '" width="' + size + '" height="' + size + '" alt="">';
    return '<span class="mascot-character mascot-cell-' + a.cell + '" style="--mascot-size:' + size + 'px;background-image:url(&quot;' + BASE + '/img/mascot/' + esc(a.file) + '&quot;)" aria-hidden="true"></span>';
  }
  function mascotMessage(key, copy, extra) {
    return '<div class="mascot mascot-dialogue">' + mascotArt(key, 64) + '<div class="mascot-speech"><p>' + esc(copy) + '</p>' + (extra ? '<p>' + esc(extra) + '</p>' : '') + '</div></div>';
  }
  function renderTree() {
    var el = $('[data-my-tree]'); if (!el) return;
    var levels = MASCOT.tree.levels || [], count = countDone(), index = 0;
    levels.forEach(function (level, i) { if (count >= level.min) index = i; });
    var level = levels[index]; if (!level) return;
    var treeImage = $('[data-tree-art]', el);
    if (treeImage && level.art) treeImage.src = BASE + '/img/mascot/' + level.art;
    el.setAttribute('data-tree-level', index);
    $('[data-tree-name]', el).textContent = level.name;
    $('[data-tree-hint]', el).textContent = level.hint;
    $('[data-tree-progress]', el).textContent = count + ' bài đã hoàn thành' + (levels[index + 1] ? ' · còn ' + (levels[index + 1].min - count) + ' bài để thành ' + levels[index + 1].name : ' · cây vẫn lớn cùng kiến thức của bạn');
    var last = S.days.slice().sort().pop(), daysAway = last ? Math.floor((Date.parse(today() + 'T00:00:00') - Date.parse(last + 'T00:00:00')) / 864e5) : 0;
    var sleeping = daysAway >= (MASCOT.tree.inactive_days || 7);
    el.classList.toggle('is-sleeping', sleeping);
    var treeMascot = $('[data-tree-mascot]', el);
    if (treeMascot) treeMascot.innerHTML = mascotArt(sleeping ? 'dsoc-sleep' : 'dsoc', 88);
    $('[data-tree-companion]', el).textContent = mascotCopy(sleeping ? 'sleeping' : daysAway > 1 ? 'return' : 'welcome');
  }

  // ---------- toast ----------
  var toastTimer;
  function toast(msg) {
    var t = $('[data-toast]'); if (!t) return;
    t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 3800);
  }
  try {
    var pending = sessionStorage.getItem(KEY + '-toast');
    if (pending) { sessionStorage.removeItem(KEY + '-toast'); setTimeout(function () { toast(pending); }, 200); }
  } catch (e) { /* ignore */ }
  function toastNext(msg) { try { sessionStorage.setItem(KEY + '-toast', msg); } catch (e) { /* ignore */ } }

  // ---------- auth / tier UI ----------
  function applyAuth() {
    document.body.classList.toggle('is-member', isMember());
    $$('[data-show]').forEach(function (el) {
      var v = el.getAttribute('data-show'), show;
      if (v === 'guest') show = !isMember();
      else if (v === 'member') show = isMember();
      else if (v === 'acct') show = S.tier === 'acct';
      else if (v === 'ekyc') show = S.tier === 'ekyc';
      else if (v === 'not-ekyc') show = S.tier !== 'ekyc';
      el.hidden = !show;
    });
    var name = S.name || 'Nguyễn Văn A';
    $$('[data-user-name]').forEach(function (el) { el.textContent = name; });
    $$('[data-user-initial]').forEach(function (el) { el.textContent = name.trim().split(/\s+/).pop().charAt(0).toUpperCase(); });
    $$('[data-tier-badge]').forEach(function (el) {
      el.textContent = S.tier === 'ekyc' ? 'Đã eKYC' : 'Chưa eKYC';
      el.classList.toggle('is-ekyc', S.tier === 'ekyc');
    });
    var label = $('[data-demo-label]'); if (label) label.textContent = TIER_NAME[S.tier];
    $$('[data-set-tier]').forEach(function (b) { b.setAttribute('aria-checked', b.getAttribute('data-set-tier') === S.tier ? 'true' : 'false'); });
    var here = location.pathname + location.hash;
    if (!/\/dang-nhap\/?$/.test(location.pathname)) {
      $$('[data-login-link]').forEach(function (a) { a.href = BASE + '/dang-nhap/?next=' + encodeURIComponent(here); });
    }
  }

  function claimPending() {
    var n = 0;
    Object.keys(S.pending).forEach(function (id) {
      var b = BADGES.filter(function (b) { return b.id === id; })[0];
      if (b && !S.badges[id]) { S.badges[id] = { date: S.pending[id] }; logPts(b.points, 'Huy hiệu "' + b.name + '"'); n++; }
    });
    S.pending = {};
    Object.keys(S.guestDone).forEach(function (m) { var dm = doneMap(m); Object.keys(S.guestDone[m]).forEach(function (s) { dm[s] = true; }); });
    S.guestDone = {};
    if (n) toastNext('Đã nhận ' + n + ' huy hiệu đang chờ. Tiến độ học đã được lưu.');
  }
  function setTier(t) {
    S.tier = t;
    if (t !== 'guest' && !S.name) { S.name = 'Nguyễn Văn A'; S.account = '085C123456'; }
    if (t !== 'guest') claimPending();
    save();
    location.reload();
  }

  // ---------- badges ----------
  var BADGES = json('badge-data') || [];
  function today() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function recordDay() { var t = today(); if (S.days.indexOf(t) < 0) { S.days.push(t); S.days.sort(); save(); } }
  function streaks() {
    var days = S.days.map(function (d) { return Date.parse(d + 'T00:00:00'); }), best = 0, run = 0, prev = null;
    days.forEach(function (t) { run = (prev !== null && t - prev === 864e5) ? run + 1 : 1; best = Math.max(best, run); prev = t; });
    var cur = 0;
    if (days.length) {
      var last = days[days.length - 1], now = Date.parse(today() + 'T00:00:00');
      if (now - last <= 864e5) { cur = 1; for (var i = days.length - 1; i > 0 && days[i] - days[i - 1] === 864e5; i--) cur++; }
    }
    return { best: best, cur: cur };
  }
  function doneSource() { return isMember() ? S.done : S.guestDone; }
  function countDone(mod) {
    var src = doneSource(), n = 0;
    Object.keys(src).forEach(function (m) { if (!mod || m === mod) n += Object.keys(src[m]).length; });
    return n;
  }
  function progressOf(b) {
    var r = b.rule || {};
    if (r.mascot_lesson) return [S.mascotLessons[r.mascot_lesson] ? 1 : 0, 1];
    if (r.articles) return [countDone(), r.articles];
    if (r.module) return [countDone(r.module), b.total || 1];
    if (r.quiz_first) return [Object.keys(S.quizFirst).length, r.quiz_first];
    if (r.exam_perfect) return [S.examPerfect[r.exam_perfect] ? 1 : 0, 1];
    if (r.streak) return [streaks().best, r.streak];
    if (r.terms) return [Object.keys(S.terms).length, r.terms];
    if (r.explore) {
      var mx = 0; Object.keys(S.explore).forEach(function (k) { mx = Math.max(mx, Object.keys(S.explore[k]).length); });
      return [mx, r.explore];
    }
    if (r.night_owl) return [S.flags.nightOwl ? 1 : 0, 1];
    if (r.trivia_days) return [Object.keys(S.trivia).filter(function (d) { return S.trivia[d].length >= 5; }).length, r.trivia_days];
    if (r.trivia_perfect) return [Object.keys(S.trivia).filter(function (d) { return S.trivia[d].length >= 5 && S.trivia[d].every(Boolean); }).length, r.trivia_perfect];
    if (r.calc) return [Object.keys(S.calc).length, r.calc];
    if (r.game) return [S.games[r.game] && S.games[r.game].plays ? 1 : 0, 1];
    if (r.game_all) return [Object.keys(S.games).filter(function (k) { return S.games[k].plays; }).length, r.game_all];
    if (r.game_plays) return [Object.keys(S.games).reduce(function (n, k) { return n + (S.games[k].plays || 0); }, 0), r.game_plays];
    if (r.game_hard) return [Object.keys(S.games).filter(function (k) { return S.games[k].allLv && S.games[k].allLv.kho; }).length, r.game_hard];
    if (r.game_score) return [Math.min(r.game_score, Object.keys(S.games).reduce(function (m, k) { return Math.max(m, S.games[k].score || 0); }, 0)), r.game_score];
    if (r.game_dare_win) return [S.gameStats.dareWins || 0, r.game_dare_win];
    if (r.game_weeks) return [Object.keys(S.gameStats.weeks || {}).length, r.game_weeks];
    if (r.game_title) return [Object.keys(S.games).some(function (k) { var sn = S.games[k].seen; return sn && sn.n && sn.n[r.game_title]; }) ? 1 : 0, 1];
    if (r.game_titles) return [Object.keys(S.games).reduce(function (n, k) { return n + Object.keys((S.games[k].seen && S.games[k].seen.t) || {}).length; }, 0), r.game_titles];
    if (r.game_goals) return [Object.keys(S.games).filter(function (k) { return S.games[k].all; }).length, r.game_goals];
    return [0, 1];
  }
  function owned(id) { return S.badges[id] || null; }
  var queue = [];
  function award() {
    BADGES.forEach(function (b) {
      var p = progressOf(b);
      if (p[0] < p[1]) return;
      if (isMember()) { if (!S.badges[b.id]) { S.badges[b.id] = { date: today() }; logPts(b.points, 'Huy hiệu "' + b.name + '"'); queue.push(b); } }
      else if (!S.badges[b.id] && !S.pending[b.id]) { S.pending[b.id] = today(); queue.push(b); }
    });
    save();
    showNextBadge();
    refreshPoints();
  }
  var bm = $('[data-badge-modal]');
  function showNextBadge() {
    if (!bm || !bm.hidden || !queue.length) return;
    var b = queue.shift();
    $('[data-bm-img]', bm).src = b.img; $('[data-bm-img]', bm).alt = 'Huy hiệu ' + b.name;
    $('[data-bm-name]', bm).textContent = b.name;
    $('[data-bm-desc]', bm).textContent = b.desc;
    $('[data-bm-points]', bm).textContent = '+' + b.points + ' điểm';
    $('[data-bm-kicker]', bm).textContent = isMember() ? 'Huy hiệu mới!' : 'Bạn vừa đạt huy hiệu';
    var sh = $('[data-bm-share]', bm); if (sh) sh.href = b.url;
    bm.hidden = false;
    $('[data-bm-close]', bm).focus();
  }
  if (bm) {
    $('[data-bm-close]', bm).addEventListener('click', function () { bm.hidden = true; showNextBadge(); });
    bm.addEventListener('click', function (e) { if (e.target === bm) { bm.hidden = true; showNextBadge(); } });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !bm.hidden) { bm.hidden = true; showNextBadge(); } });
  }
  function points() {
    var p = countDone() * 10 + Object.keys(S.quizFirst).length * 5;
    BADGES.forEach(function (b) { if (S.badges[b.id]) p += b.points; });
    return isMember() ? p : 0;
  }
  function renderShelf(root) {
    var groups = [];
    BADGES.forEach(function (b) { if (b.group !== root.getAttribute('data-exclude-group') && groups.indexOf(b.group) < 0) groups.push(b.group); });
    root.innerHTML = groups.map(function (g) {
      return '<section class="shelf-group"><h3 class="shelf-title">' + esc(g) + '</h3><ul class="shelf">' +
        BADGES.filter(function (b) { return b.group === g; }).map(function (b) {
          var own = owned(b.id), pend = !own && S.pending[b.id], p = progressOf(b), secret = b.hidden && !own && !pend;
          var pct = Math.min(100, Math.round(p[0] / p[1] * 100));
          var status = own ? 'Đã nhận ' + own.date.split('-').reverse().join('/') : pend ? 'Đang chờ nhận · đăng nhập để lưu' : secret ? 'Tiếp tục học để khám phá' : Math.min(p[0], p[1]) + '/' + p[1];
          var inner = '<img class="badge-art' + (own || pend ? '' : ' is-locked') + (secret ? ' is-secret' : '') + '" src="' + b.img + '" alt="" width="96" height="96">' +
            '<span class="shelf-name">' + (secret ? 'Huy hiệu bí mật' : esc(b.name)) + (b.tier ? ' <span class="tag tag-outline tag-sm">' + esc(b.tier) + '</span>' : '') + '</span>' +
            '<span class="shelf-desc">' + (secret ? '???' : esc(b.desc)) + '</span>' +
            (secret ? '' : '<span class="xsmall strong">+' + b.points + ' Điểm DSC · một lần</span>') +
            (own || secret ? '' : '<span class="bar bar-thin" aria-hidden="true"><span style="width:' + pct + '%"></span></span>') +
            '<span class="xsmall ' + (own ? 'strong' : 'muted') + '">' + status + '</span>';
          var lesson = b.rule && b.rule.mascot_lesson;
          return '<li class="shelf-item' + (own ? ' is-owned' : '') + '">' + (!secret ? '<a href="' + b.url + (lesson && !own ? '#bai-hoc' : '') + '">' + inner + (!own ? '<span class="small strong">' + (lesson ? 'Học để mở huy hiệu' : 'Xem cách mở huy hiệu') + ' →</span>' : '') + '</a>' : '<div>' + inner + '</div>') + '</li>';
        }).join('') + '</ul></section>';
    }).join('');
  }

  // demo panel
  var dToggle = $('[data-demo-toggle]'), dBody = $('[data-demo-body]');
  if (dToggle) {
    dToggle.addEventListener('click', function () {
      var open = dBody.hidden;
      dBody.hidden = !open;
      dToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !dBody.hidden) { dBody.hidden = true; dToggle.setAttribute('aria-expanded', 'false'); } });
  }
  $$('[data-set-tier]').forEach(function (b) { b.addEventListener('click', function () { setTier(b.getAttribute('data-set-tier')); }); });
  $$('[data-reset]').forEach(function (b) {
    b.addEventListener('click', function () {
      S.done = {}; S.quiz = {}; S.certs = {}; S.daily = null; S.checkin = []; S.bonus = 0; S.spent = 0; S.gifts = {}; S.survey = null; S.surveyRewarded = false;
      S.calc = {}; S.trivia = {}; S.codes = {}; S.log = []; S.events = {};
      S.mascotLessons = {}; S.games = {}; S.gameStats = { dareWins: 0, weeks: {} };
      S.badges = {}; S.pending = {}; S.guestDone = {}; S.quizFirst = {};
      S.days = []; S.terms = {}; S.explore = {}; S.flags = {}; S.examPerfect = {};
      save(); toastNext('Đã xoá tiến độ học, điểm và quà đã đổi.'); location.reload();
    });
  });
  $$('[data-logout]').forEach(function (b) { b.addEventListener('click', function () { S.tier = 'guest'; save(); location.href = BASE + '/'; }); });

  applyAuth();

  // ---------- thanh thông báo đầu trang ----------
  $$('[data-ann-close]').forEach(function (b) {
    b.addEventListener('click', function () {
      var bar = b.closest('[data-ann]'); bar.hidden = true;
      S.ann[bar.getAttribute('data-ann')] = true; save();
    });
  });

  // ---------- home filters ----------
  var fGroup = $('[data-filter-group]');
  function applyFilter(level) {
    $$('[data-filter]', fGroup).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-filter') === level ? 'true' : 'false'); });
    $$('.module-card').forEach(function (c) { c.classList.toggle('is-filtered', level !== 'all' && c.getAttribute('data-level') !== level); });
  }
  if (fGroup) {
    $$('[data-filter]', fGroup).forEach(function (b) { b.addEventListener('click', function () { applyFilter(b.getAttribute('data-filter')); }); });
    $$('[data-filter-link]').forEach(function (a) { a.addEventListener('click', function () { applyFilter(a.getAttribute('data-filter-link')); }); });
  }
  $$('[data-module-progress]').forEach(function (el) {
    var m = el.getAttribute('data-module-progress'), total = +el.getAttribute('data-total');
    if (!isMember()) { el.textContent = 'Miễn phí'; return; }
    var n = Object.keys(doneMap(m)).length;
    el.textContent = n ? (n + '/' + total + ' đã đọc') : 'Chưa bắt đầu';
  });

  // ---------- module + article: progress & locks ----------
  var MOD = json('module-data');
  function refreshProgress() {
    if (!MOD) return;
    var dm = doneMap(MOD.slug), total = MOD.articles.length;
    var n = MOD.articles.filter(function (a) { return dm[a.slug]; }).length;
    var pct = Math.round(n / total * 100);
    $$('[data-done-count]').forEach(function (el) { el.textContent = n; });
    $$('[data-done-pct]').forEach(function (el) { el.textContent = pct + '%'; });
    $$('[data-progress-fill]').forEach(function (el) { el.style.width = pct + '%'; });
    $$('[data-progressbar]').forEach(function (el) { el.setAttribute('aria-valuenow', n); });
    $$('[data-slug]').forEach(function (row) {
      var slug = row.getAttribute('data-slug'), tier = row.getAttribute('data-tier') || 'free';
      var locked = rank() < RANK[tier];
      var done = isMember() && !!dm[slug];
      row.classList.toggle('is-locked', locked);
      row.classList.toggle('is-done', done && !locked);
      var sr = $('[data-row-state]', row);
      if (sr) sr.textContent = locked ? ' (đã khoá)' : done ? ' (đã đọc)' : '';
    });
    var cont = $('[data-continue-link]');
    if (cont) {
      var next = null;
      for (var i = 0; i < MOD.articles.length; i++) {
        var a = MOD.articles[i];
        if (!dm[a.slug] && rank() >= RANK[a.tier]) { next = a; break; }
      }
      if (isMember() && n > 0 && next) { cont.href = next.url; cont.firstChild.textContent = 'Tiếp tục: Bài ' + next.num + ' '; }
      else if (isMember() && n === total) { cont.firstChild.textContent = 'Đã hoàn thành · Đọc lại '; }
    }
  }
  refreshProgress();

  $$('[data-pdf]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (rank() < RANK.acct) { location.href = BASE + '/quyen-loi/#mo-tai-khoan'; return; }
      toast('Bản demo: tải PDF sẽ có ở bản chính thức.');
    });
  });

  // ---------- learning paths: progress counted from finished lessons ("<module>/<article>" keys) ----------
  function parseKeys(el, attr) { try { return JSON.parse(el.getAttribute(attr)) || []; } catch (e) { return []; } }
  function pathDone(keys) {
    var src = doneSource();
    return keys.filter(function (k) { var p = k.split('/'); return src[p[0]] && src[p[0]][p[1]]; }).length;
  }
  $$('[data-path-keys]').forEach(function (el) {
    var keys = parseKeys(el, 'data-path-keys');
    if (!keys.length) return;
    var n = isMember() ? pathDone(keys) : 0, pct = Math.round(n / keys.length * 100);
    $$('[data-path-fill]', el).forEach(function (f) { f.style.width = pct + '%'; });
    $$('[data-path-count]', el).forEach(function (c) { c.textContent = isMember() ? (n + '/' + keys.length + ' bài đã xong') : ''; });
  });
  $$('[data-item-keys]').forEach(function (el) {
    var keys = parseKeys(el, 'data-item-keys');
    el.classList.toggle('is-done', isMember() && keys.length > 0 && pathDone(keys) === keys.length);
  });

  // ---------- lộ trình dạng bản đồ chặng: tiến độ từng chặng + "Hành trình của bạn" ----------
  function keyDone(k) { var src = doneSource(), p = k.split('/'); return !!(src[p[0]] && src[p[0]][p[1]]); }
  $$('[data-stage-keys]').forEach(function (el) {
    var keys = parseKeys(el, 'data-stage-keys'); if (!keys.length) return;
    var n = isMember() ? pathDone(keys) : 0;
    el.classList.toggle('is-done', isMember() && n === keys.length);
    el.classList.toggle('is-active', isMember() && n > 0 && n < keys.length);
    var c = $('[data-stage-count]', el);
    if (c && isMember()) c.textContent = n === keys.length ? 'Đã xong ' + n + '/' + keys.length + ' bài ✓' : n + '/' + keys.length + ' bài đã xong';
  });
  var currentStage = $$('.rstage').filter(function (el) { return !el.classList.contains('is-done'); })[0];
  if (currentStage) { var guide = $('.stage-companion', currentStage); if (guide) guide.hidden = false; currentStage.classList.add('is-current-branch'); }
  var jb = $('[data-journey]');
  if (jb) {
    var stagesK = []; try { stagesK = JSON.parse(jb.getAttribute('data-journey')) || []; } catch (e) { stagesK = []; }
    var sDone = isMember() ? stagesK.filter(function (k) { return k.length && pathDone(k) === k.length; }).length : 0;
    $('[data-journey-done]', jb).textContent = sDone;
    $('[data-journey-fill]', jb).style.width = (stagesK.length ? Math.round(sDone / stagesK.length * 100) : 0) + '%';
    if (isMember()) {
      var nextA = null;
      $$('.rstage [data-item-keys]').some(function (li) {
        var ks = parseKeys(li, 'data-item-keys'), a = $('a', li);
        if (a && ks.some(function (k) { return !keyDone(k); })) { nextA = a; return true; }
        return false;
      });
      var nb = $('[data-journey-next]', jb);
      if (nextA && pathDone(parseKeys($('[data-path-keys]', jb) || jb, 'data-path-keys')) > 0) {
        nb.href = nextA.href; nb.textContent = 'Học tiếp: ' + $('.ri-title', nextA).textContent;
      } else if (!nextA && sDone) { nb.textContent = 'Xem lại lộ trình'; nb.href = '#'; }
    }
  }

  // ---------- trang chủ: "Tiếp tục học" cho người quay lại ----------
  var HP = json('home-paths'), hc = $('[data-home-continue]');
  if (HP && hc && isMember()) {
    var best = null;
    HP.forEach(function (p) {
      if (!p.lkeys.length) return;
      var n = p.lkeys.filter(keyDone).length;
      if (n > 0 && n < p.lkeys.length && (!best || n / p.lkeys.length > best.n / best.p.lkeys.length)) best = { p: p, n: n };
    });
    if (!best && S.survey && S.survey.paths) {
      var sp = HP.filter(function (p) { return p.slug === S.survey.paths[0]; })[0];
      if (sp) best = { p: sp, n: sp.lkeys.filter(keyDone).length, fromSurvey: true };
    }
    if (best) {
      var nk = best.p.lkeys.filter(function (k) { return !keyDone(k); })[0], les = nk && best.p.lessons[nk];
      hc.href = les ? les.url : best.p.url;
      $('[data-hc-kicker]', hc).textContent = (best.n ? 'Tiếp tục học' : 'Lộ trình gợi ý cho bạn') + ' · ' + best.p.title;
      $('[data-hc-title]', hc).textContent = les ? les.title : best.p.title;
      $('[data-hc-fill]', hc).style.width = (best.p.lkeys.length ? Math.round(best.n / best.p.lkeys.length * 100) : 0) + '%';
      $('[data-hc-count]', hc).textContent = best.p.lkeys.length ? best.n + '/' + best.p.lkeys.length + ' bài' : '';
      $('[data-hc-btn]', hc).textContent = best.n ? 'Học tiếp' : 'Bắt đầu học';
    } else {
      hc.href = BASE + '/tim-lo-trinh/';
      $('[data-hc-kicker]', hc).textContent = 'Bắt đầu học';
      $('[data-hc-title]', hc).textContent = 'Chưa chọn lộ trình? Trả lời 4 câu để nhận gợi ý';
      $('[data-hc-btn]', hc).textContent = 'Tìm lộ trình';
    }
  }

  // ---------- khảo sát "Tìm lộ trình cho bạn" ----------
  var SV = json('survey-data'), svRoot = $('[data-survey]');
  if (SV && svRoot) initSurvey();
  function initSurvey() {
    var Q = SV.questions, step = 0, ans = {};
    if (S.survey && S.survey.ans && S.survey.paths) { ans = S.survey.ans; step = Q.length; }
    function pick() {
      for (var i = 0; i < SV.rules.length; i++) {
        var w = SV.rules[i].when || {};
        var ok = Object.keys(w).every(function (k) { return String(w[k]).split('|').indexOf(String(ans[k])) >= 0; });
        if (ok) return SV.rules[i].paths;
      }
      return Object.keys(SV.paths).slice(0, 3);
    }
    function bars(n) {
      var h = '<div class="sv-steps" aria-hidden="true">';
      for (var i = 0; i < Q.length; i++) h += '<span' + (i < n ? ' class="on"' : '') + '></span>';
      return h + '</div>';
    }
    function render(focus) {
      var guide = $('[data-survey-companion] .mascot-speech');
      if (guide) guide.textContent = mascotCopy(step < Q.length ? 'survey' : 'survey_result');
      if (step < Q.length) {
        var q = Q[step];
        svRoot.innerHTML = bars(step + 1) +
          '<p class="sv-count">Câu ' + (step + 1) + '/' + Q.length + '</p><p class="sv-q" id="sv-q">' + esc(q.q) + '</p>' +
          '<div class="sv-opts" role="group" aria-labelledby="sv-q">' + q.o.map(function (o) {
            return '<button type="button" class="sv-opt" data-v="' + esc(o[0]) + '" aria-pressed="' + (ans[q.k] === String(o[0])) + '"><strong>' + esc(o[1]) + '</strong><span>' + esc(o[2] || '') + '</span></button>';
          }).join('') + '</div>' +
          (step ? '<button type="button" class="sv-back" data-sv-back>← Quay lại</button>' : '');
        $$('.sv-opt', svRoot).forEach(function (b) {
          b.addEventListener('click', function () { ans[q.k] = b.getAttribute('data-v'); step++; render(true); });
        });
        var bk = $('[data-sv-back]', svRoot); if (bk) bk.addEventListener('click', function () { step--; render(true); });
        if (focus) $('.sv-opt', svRoot).focus();
        return;
      }
      var ids = pick(), p = SV.paths[ids[0]], hpw = +ans.time || 3, weeks = Math.max(1, Math.ceil(p.hours / hpw));
      var fresh = !S.survey || S.survey.paths[0] !== ids[0];
      S.survey = { ans: ans, paths: ids, date: today() };
      var reward = isMember() && !S.surveyRewarded && SV.points;
      if (reward) S.surveyRewarded = true;
      save();
      svRoot.innerHTML = bars(Q.length) +
        '<p class="sv-count">Cành học phù hợp với bạn</p>' +
        '<div class="sv-card"><span class="sv-group">' + esc(p.group) + '</span><strong class="sv-title">' + esc(p.title) + '</strong>' +
        '<p class="small">' + esc(p.goal) + '</p>' +
        '<ul class="sv-facts"><li><strong>' + p.stages + '</strong> chặng</li><li>khoảng <strong>' + weeks + ' tuần</strong> với ' + (hpw === 1 ? 'dưới 1 giờ' : hpw + ' giờ') + ' mỗi tuần</li></ul>' +
        '<p class="small">Bài đầu tiên (miễn phí): <a class="strong" href="' + p.first.url + '">' + esc(p.first.title) + '</a></p>' +
        '<div class="btn-row"><a class="btn btn-primary btn-sm" href="' + p.first.url + '">Bắt đầu học</a><a class="btn btn-outline btn-sm" href="' + p.url + '">Xem cả lộ trình</a></div></div>' +
        '<p class="small strong sv-alt-h">Có thể bạn cũng hợp với</p><ul class="sv-alt">' + ids.slice(1).map(function (id) {
          var o = SV.paths[id]; return '<li><a href="' + o.url + '">' + esc(o.title) + '</a></li>';
        }).join('') + '</ul>' +
        (isMember() ? '<p class="xsmall muted">Kết quả đã được lưu vào tài khoản của bạn.</p>'
          : '<p class="xsmall"><a class="strong" href="' + BASE + '/dang-nhap/?next=' + encodeURIComponent(location.pathname) + '">Đăng nhập</a> để lưu kết quả và nhận +' + SV.points + ' Điểm DSC.</p>') +
        '<button type="button" class="sv-back" data-sv-again>Làm lại khảo sát</button>';
      $('[data-sv-again]', svRoot).addEventListener('click', function () { step = 0; ans = {}; render(true); });
      if (reward) addPoints(SV.points, 'Hoàn thành khảo sát: +' + SV.points + ' Điểm DSC');
      if (focus && fresh) $('.sv-title', svRoot).setAttribute('tabindex', '-1'), $('.sv-title', svRoot).focus();
    }
    render(false);
  }

  // ---------- chuyển động: hiện dần khi cuộn tới, đếm số trên hero ----------
  (function () {
    var els = $$('[data-reveal]');
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!els.length || reduce || !('IntersectionObserver' in window)) return;
    document.documentElement.classList.add('motion');
    els.forEach(function (el) {
      var kids = el.classList.contains('compare-wrap') ? $$('tbody tr', el) : Array.prototype.slice.call(el.children);
      kids.forEach(function (k, i) { k.style.setProperty('--i', i); });
      $$('.pc-day, .play-badges img', el).forEach(function (k) {
        k.style.setProperty('--n', Array.prototype.indexOf.call(k.parentNode.children, k));
      });
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.05 });
    els.forEach(function (el) { io.observe(el); });
    $$('[data-countup] strong').forEach(function (el) {
      var txt = el.textContent.trim();
      if (!/^[0-9]+$/.test(txt)) return;
      var to = parseInt(txt, 10), t0 = null;
      function step(ts) {
        if (!t0) t0 = ts;
        var p = Math.min(1, (ts - t0) / 900);
        el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      }
      el.textContent = '0';
      setTimeout(function () { requestAnimationFrame(step); }, 400);
    });
  })();

  // ---------- course catalog: facet filters (price / topic / level) ----------
  var facetRoot = $('[data-facets]');
  if (facetRoot) {
    var sel = {};
    var applyFacets = function () {
      var shown = 0;
      $$('[data-facet-item]', facetRoot).forEach(function (it) {
        var ok = Object.keys(sel).every(function (f) {
          return sel[f] === 'all' || (it.getAttribute('data-' + f) || '').split(' ').indexOf(sel[f]) >= 0;
        });
        it.classList.toggle('is-filtered', !ok);
        if (ok) shown++;
      });
      var empty = $('[data-facet-empty]', facetRoot);
      if (empty) empty.hidden = shown > 0;
    };
    $$('[data-facet]', facetRoot).forEach(function (g) {
      var f = g.getAttribute('data-facet');
      sel[f] = 'all';
      $$('[data-value]', g).forEach(function (b) {
        b.addEventListener('click', function () {
          sel[f] = b.getAttribute('data-value');
          $$('[data-value]', g).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
          applyFacets();
        });
      });
    });
  }

  $$('[data-zalo]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (!isMember()) { location.href = BASE + '/dang-nhap/?next=' + encodeURIComponent(location.pathname); return; }
      toast('Bản demo: nhắc lịch qua Zalo sẽ có ở bản chính thức.');
    });
  });

  // ---------- article ----------
  var articleSlug = document.body.getAttribute('data-article');
  if (articleSlug && MOD) initArticle();

  function initArticle() {
    var required = document.body.getAttribute('data-tier-required') || 'free';
    var locked = rank() < RANK[required];
    var dm = doneMap(MOD.slug);

    // reading progress
    var fill = $('[data-reading-fill]'), art = $('.article');
    function onScroll() {
      if (!fill || !art) return;
      var r = art.getBoundingClientRect(), h = art.offsetHeight - window.innerHeight;
      var p = h > 0 ? Math.min(1, Math.max(0, -r.top / h)) : 1;
      fill.style.width = (p * 100) + '%';
    }
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

    // TOC highlight
    var links = $$('[data-toc-link]');
    if ('IntersectionObserver' in window && links.length) {
      var map = {};
      links.forEach(function (l) { map[l.getAttribute('href').slice(1)] = l; });
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            links.forEach(function (l) { l.classList.remove('is-active'); });
            var l = map[en.target.id]; if (l) l.classList.add('is-active');
          }
        });
      }, { rootMargin: '0px 0px -70% 0px' });
      Object.keys(map).forEach(function (id) { var el = document.getElementById(id); if (el) io.observe(el); });
    }

    // paywall
    if (locked) {
      document.body.classList.add('is-locked-page');
      var pw = $('[data-paywall]'); pw.hidden = false;
      var vEl = $('[data-video-el]');
      if (vEl) {
        var src = $('[data-video-src]', vEl); if (src) src.remove();
        vEl.removeAttribute('controls'); vEl.setAttribute('tabindex', '-1'); vEl.setAttribute('aria-hidden', 'true');
        $('[data-video-lock]').hidden = false; vEl.parentNode.classList.add('is-locked');
      }
      var needEkyc = required === 'ekyc';
      var steps = [];
      if (!isMember()) {
        steps.push(['now', '1', 'Mở tài khoản DSC · miễn phí']);
        if (needEkyc) steps.push(['todo', '2', 'Xác thực eKYC · khoảng 3 phút']);
        $('[data-pw-title]').textContent = needEkyc ? 'Mở tài khoản và xác thực eKYC để đọc tiếp' : 'Mở tài khoản DSC để đọc tiếp bài viết này';
        $('[data-pw-cta]').textContent = 'Mở tài khoản';
      } else {
        steps.push(['done', '✓', 'Mở tài khoản DSC']);
        steps.push(['now', '2', 'Xác thực eKYC · khoảng 3 phút']);
        $('[data-pw-title]').textContent = 'Còn một bước: xác thực eKYC để mở khoá';
        $('[data-pw-cta]').textContent = 'Xác thực eKYC ngay';
      }
      $('[data-pw-steps]').innerHTML = steps.map(function (s) {
        return '<li class="is-' + s[0] + '"><span class="n" aria-hidden="true">' + s[1] + '</span><span>' + s[2] + '</span></li>';
      }).join('');
    }

    // quiz
    var Q = json('quiz-data');
    var quiz = $('[data-quiz]');
    var right = {};
    var total = Q ? Q.answers.length : 0;
    var nextLink = $('[data-next-link]');
    var nextKicker = $('[data-next-kicker]');
    var kickerOrig = nextKicker ? nextKicker.textContent : '';
    var already = isMember() && !!dm[articleSlug];

    var anyWrong = false;
    function allRight() { return total > 0 && Object.keys(right).length === total; }
    // điểm nhận khi hoàn thành bài: 10 + 5 nếu đúng hết ngay lần đầu (chỉ tính một lần)
    function reward() { return 10 + (!anyWrong && !S.quizFirst[articleSlug] ? 5 : 0); }
    function noteCompletion() {
      if (!anyWrong) S.quizFirst[articleSlug] = true;
      var h = new Date().getHours(); if (h >= 23 || h < 4) S.flags.nightOwl = true;
      save();
    }
    recordDay();
    // badge hint for the module badge
    var mb = BADGES.filter(function (b) { return b.rule && b.rule.module === MOD.slug; })[0], hint = $('[data-badge-hint]');
    if (mb && hint && isMember() && !owned(mb.id)) {
      var left = MOD.articles.length - countDone(MOD.slug);
      if (left > 0) { hint.hidden = false; hint.textContent = 'Còn ' + left + ' bài viết nữa để nhận huy hiệu "' + mb.name + '".'; }
    }
    function refreshQuiz() {
      var n = Object.keys(right).length;
      var bar = $('[data-quiz-bar]');
      if (bar) {
        $('[data-quiz-score]').textContent = n + '/' + total + ' câu đúng';
        var msg = $('[data-quiz-msg]');
        if (already) { bar.classList.add('is-done'); msg.textContent = 'Bạn đã hoàn thành bài viết này.'; }
        else if (allRight()) { bar.classList.add('is-done'); msg.textContent = isMember() ? 'Tuyệt vời! Chuyển sang bài tiếp theo để hoàn thành bài này và nhận +' + reward() + ' điểm.' : 'Tuyệt vời! Đăng nhập để lưu hoàn thành bài viết và nhận +' + reward() + ' điểm.'; }
        else { bar.classList.remove('is-done'); msg.textContent = 'Trả lời đúng tất cả để hoàn thành bài viết · +' + reward() + ' điểm.'; }
      }
      if (nextLink) {
        var complete = allRight() && !already;
        nextLink.classList.toggle('is-complete', complete);
        if (nextKicker) nextKicker.textContent = complete ? 'Hoàn thành · +' + reward() + ' điểm · ' + kickerOrig.charAt(0).toLowerCase() + kickerOrig.slice(1) : kickerOrig;
      }
      var note = $('[data-next-note]');
      if (note) note.hidden = !(isMember() && !already && !allRight() && !locked && total > 0);
    }
    if (quiz && Q) {
      $$('.quiz-q', quiz).forEach(function (qel) {
        var qi = +qel.getAttribute('data-q');
        var fb = $('.quiz-fb', qel);
        $$('.quiz-opt', qel).forEach(function (btn) {
          btn.addEventListener('click', function () {
            var oi = +btn.getAttribute('data-opt');
            $$('.quiz-opt', qel).forEach(function (b) { b.classList.remove('is-right', 'is-wrong'); b.setAttribute('aria-checked', 'false'); });
            btn.setAttribute('aria-checked', 'true');
            fb.hidden = false;
            if (oi === Q.answers[qi]) {
              btn.classList.add('is-right'); qel.classList.add('is-right'); right[qi] = true;
              fb.innerHTML = mascotMessage('dsoc-happy', mascotCopy('quiz_right'), Q.explains[qi] || '');
            } else {
              btn.classList.add('is-wrong'); qel.classList.remove('is-right'); delete right[qi];
              fb.innerHTML = mascotMessage('khi-think', mascotCopy('quiz_wrong'), mascotCopy('quiz_retry') + ' ' + (Q.explains[qi] || ''));
              anyWrong = true;
            }
            refreshQuiz();
            if (allRight() && !locked) bump('quiz', articleSlug);
            if (allRight() && !isMember() && !locked) {
              S.guestDone[MOD.slug] = S.guestDone[MOD.slug] || {};
              S.guestDone[MOD.slug][articleSlug] = true;
              noteCompletion();
              bump('read', articleSlug);
              award();
            }
          });
        });
      });
    }
    refreshQuiz();

    if (nextLink) {
      nextLink.addEventListener('click', function (e) {
        if (!allRight() || already) return;
        if (!isMember()) { e.preventDefault(); $('[data-modal]').hidden = false; $('[data-modal] .btn').focus(); return; }
        var got = reward();
        logPts(got, 'Hoàn thành bài "' + document.title.split(' — ')[0] + '"');
        dm[articleSlug] = true; S.quiz[MOD.slug + '/' + articleSlug] = true; noteCompletion();
        bump('read', articleSlug);
        var idx = MOD.articles.map(function (a) { return a.slug; }).indexOf(articleSlug);
        toastNext('Đã hoàn thành bài ' + MOD.articles[idx].num + ' · +' + got + ' Điểm DSC.');
      });
    }
    var modal = $('[data-modal]');
    if (modal) {
      modal.addEventListener('click', function (e) { if (e.target === modal) modal.hidden = true; });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') modal.hidden = true; });
    }

    $$('[data-feedback]').forEach(function (b) {
      b.addEventListener('click', function () {
        $$('[data-feedback]').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
        b.setAttribute('aria-pressed', 'true');
        toast('Cảm ơn bạn đã góp ý!');
      });
    });

    initTerms();
    $$('[data-component]').forEach(mountComponent);
    initExercises(locked);
    initSaveNotes();
  }

  // ---------- bài tập tính toán (tự chấm) ----------
  // Đọc số kiểu Việt Nam: "4,03" = 4.03 ; "26.000" = 26000 ; "1.234,5" = 1234.5
  function parseNum(v) {
    v = String(v || '').replace(/[\s%đ₫]/g, '').replace(/[−–]/g, '-');
    if (!v) return NaN;
    if (v.indexOf(',') >= 0) v = v.replace(/\./g, '').replace(',', '.');
    else if (/^-?\d{1,3}(\.\d{3})+$/.test(v)) v = v.replace(/\./g, '');
    return /^-?\d*\.?\d+$/.test(v) ? parseFloat(v) : NaN;
  }
  function initExercises(locked) {
    var root = $('[data-exercises]'); if (!root) return;
    if (locked) { root.hidden = true; return; }
    $$('[data-ex]', root).forEach(function (li) {
      var key = articleSlug + '#' + li.getAttribute('data-ex');
      var ans = parseFloat(li.getAttribute('data-ans')), tol = parseFloat(li.getAttribute('data-tol')) || 0.01;
      var input = $('[data-ex-input]', li), fb = $('[data-ex-fb]', li), sol = $('[data-ex-sol]', li), tries = 0;
      function solved(first) {
        li.classList.add('is-right'); fb.hidden = false; if (sol) sol.hidden = false;
        fb.innerHTML = '<strong>Chính xác.</strong> ' + (first ? (isMember() ? '+5 Điểm DSC.' : '<a href="' + BASE + '/dang-nhap/">Đăng nhập</a> để nhận +5 Điểm DSC.') : 'Bạn đã giải bài này.');
      }
      if (isMember() && S.calc[key]) { input.value = String(ans).replace('.', ','); solved(false); }
      function check() {
        var v = parseNum(input.value);
        fb.hidden = false;
        if (isNaN(v)) { fb.innerHTML = 'Nhập một con số, ví dụ <strong>4,5</strong>.'; input.focus(); return; }
        tries++;
        if (Math.abs(v - ans) <= tol) {
          var first = isMember() && !S.calc[key];
          if (first) { S.calc[key] = today(); recordDay(); save(); addPoints(5, 'Giải đúng bài tập · +5 Điểm DSC'); award(); }
          solved(first || (!isMember()));
        } else {
          li.classList.remove('is-right');
          fb.innerHTML = '<strong>Chưa đúng.</strong> ' + (tries >= 2 && sol ? 'Xem lời giải bên dưới rồi thử lại.' : 'Kiểm tra lại phép tính, hoặc bấm Gợi ý.');
          if (tries >= 2 && sol) sol.hidden = false;
        }
      }
      $('[data-ex-check]', li).addEventListener('click', check);
      input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); check(); } });
      var hb = $('[data-ex-hint]', li);
      if (hb) hb.addEventListener('click', function () {
        var h = $('[data-ex-hint-text]', li); h.hidden = !h.hidden; hb.setAttribute('aria-expanded', String(!h.hidden));
      });
    });
  }

  // ---------- lưu bài, ghi chú cá nhân ----------
  function initSaveNotes() {
    var url = location.pathname, sb = $('[data-save-article]'), title = sb ? sb.getAttribute('data-title') : document.title;
    function paint() {
      if (!sb) return;
      var on = isMember() && !!S.saved[url];
      sb.setAttribute('aria-pressed', String(on));
      $('[data-save-label]', sb).textContent = on ? 'Đã lưu' : 'Lưu bài';
    }
    if (sb) sb.addEventListener('click', function () {
      if (!isMember()) { goLogin(); return; }
      if (S.saved[url]) { delete S.saved[url]; toast('Đã bỏ lưu bài.'); }
      else { S.saved[url] = { t: title, d: today() }; toast('Đã lưu. Xem lại ở Học tập của tôi.'); }
      save(); paint();
    });
    paint();
    var ta = $('[data-note]'), st = $('[data-note-status]'), timer;
    if (!ta || !isMember()) return;
    if (S.notes[url]) { ta.value = S.notes[url].x; st.textContent = 'Đã lưu ' + S.notes[url].d.split('-').reverse().join('/'); }
    ta.addEventListener('input', function () {
      st.textContent = 'Đang lưu…';
      clearTimeout(timer);
      timer = setTimeout(function () {
        var x = ta.value.trim();
        if (x) S.notes[url] = { t: title, x: x, d: today() }; else delete S.notes[url];
        save(); st.textContent = x ? 'Đã lưu' : '';
      }, 600);
    });
  }

  // ---------- glossary popovers ----------
  var GL = null, pop = null, popBtn = null;
  function closePop() { if (pop) { pop.remove(); pop = null; } if (popBtn) { popBtn.setAttribute('aria-expanded', 'false'); popBtn = null; } }
  function initTerms() {
    var terms = $$('.term');
    if (!terms.length) return;
    function show(btn) {
      var key = btn.getAttribute('data-term'), g = GL && GL[key];
      closePop();
      if (!g) return;
      pop = document.createElement('div');
      pop.className = 'term-pop'; pop.setAttribute('role', 'note');
      pop.innerHTML = '<strong>' + esc(g.term) + '</strong>' + esc(g.def) + '<br><a href="' + BASE + '/thuat-ngu/#' + key + '">Xem trong Thuật ngữ</a>';
      document.body.appendChild(pop);
      var r = btn.getBoundingClientRect();
      var left = Math.min(r.left + window.scrollX, window.scrollX + document.documentElement.clientWidth - pop.offsetWidth - 16);
      pop.style.left = Math.max(16, left) + 'px';
      pop.style.top = (r.bottom + window.scrollY + 8) + 'px';
      popBtn = btn; btn.setAttribute('aria-expanded', 'true');
      if (!S.terms[key]) { S.terms[key] = true; save(); award(); }
    }
    terms.forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        if (popBtn === btn) { closePop(); return; }
        if (GL) { show(btn); return; }
        fetch(BASE + '/data/glossary.json').then(function (r) { return r.json(); }).then(function (d) { GL = d; show(btn); }).catch(function () { /* offline */ });
      });
    });
    document.addEventListener('click', function (e) { if (pop && !pop.contains(e.target)) closePop(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closePop(); });
    window.addEventListener('resize', closePop);
  }

  // ---------- interactive components ----------
  function explored(kind) {
    var slug = document.body.getAttribute('data-article') || 'x';
    S.explore[slug] = S.explore[slug] || {};
    if (S.explore[slug][kind]) return;
    S.explore[slug][kind] = true; save(); award();
  }
  function mountComponent(el) {
    var type = el.getAttribute('data-component');
    if (type === 'chain') return chain(el);
    if (type === 'rate-sim') return rateSim(el);
    if (type === 'sector-sort') return sectorSort(el);
    if (type === 'live-rate') return liveRate(el);
  }

  function chain(el) {
    var D = {
      up: { labels: ['Lãi suất điều hành tăng', 'Lãi suất cho vay và huy động tăng', 'Chi phí vốn doanh nghiệp tăng', 'Định giá P/E chịu áp lực', 'Dòng tiền chuyển sang tiết kiệm'],
        ex: ['NHNN nâng lãi suất tái cấp vốn, tái chiết khấu hoặc hút tiền qua OMO để kiềm chế lạm phát hay giữ ổn định tỷ giá.',
          'Ngân hàng phải trả lãi cao hơn để huy động, nên cũng nâng lãi suất cho vay. Quá trình này thường có độ trễ vài tuần đến vài tháng.',
          'Doanh nghiệp vay nợ nhiều trả lãi cao hơn, lợi nhuận bị thu hẹp. Ngành dùng đòn bẩy cao như bất động sản chịu ảnh hưởng rõ nhất.',
          'Tỷ suất chiết khấu tăng làm giá trị hiện tại của dòng tiền tương lai giảm, nên mức P/E hợp lý đi xuống.',
          'Lãi tiết kiệm hấp dẫn hơn nên một phần dòng tiền rời chứng khoán, thanh khoản thị trường thường giảm.'] },
      down: { labels: ['Lãi suất điều hành giảm', 'Lãi suất cho vay và huy động giảm', 'Chi phí vốn doanh nghiệp giảm', 'Định giá P/E được hỗ trợ', 'Dòng tiền quay lại chứng khoán'],
        ex: ['NHNN hạ lãi suất điều hành hoặc bơm tiền qua OMO để hỗ trợ tăng trưởng khi lạm phát trong tầm kiểm soát.',
          'Mặt bằng lãi suất huy động và cho vay giảm dần theo, thường có độ trễ.',
          'Chi phí lãi vay giảm giúp cải thiện lợi nhuận, nhất là với doanh nghiệp nợ vay lớn.',
          'Tỷ suất chiết khấu giảm làm giá trị hiện tại của dòng tiền tương lai tăng, hỗ trợ mức P/E cao hơn.',
          'Kênh tiết kiệm kém hấp dẫn hơn nên dòng tiền có xu hướng tìm đến cổ phiếu, thanh khoản thường cải thiện.'] }
    };
    var dir = 'up', step = 0;
    el.className = 'cmp';
    el.setAttribute('aria-label', 'Sơ đồ truyền dẫn lãi suất');
    function render() {
      var d = D[dir];
      el.innerHTML =
        '<h3>Sơ đồ: lãi suất lan vào thị trường ra sao?</h3>' +
        '<p class="hint">Chọn chiều thay đổi, rồi bấm "Bước tiếp" để xem từng mắt xích.</p>' +
        '<div class="btn-row" style="margin-top:16px"><span class="strong small">NHNN</span>' +
        '<button type="button" class="chip" data-dir="up" aria-pressed="' + (dir === 'up') + '">Tăng lãi suất</button>' +
        '<button type="button" class="chip" data-dir="down" aria-pressed="' + (dir === 'down') + '">Giảm lãi suất</button></div>' +
        '<ol class="chain-nodes">' + d.labels.map(function (l, i) {
          return '<li class="' + (i <= step ? 'is-on ' : '') + (i === step ? 'is-cur' : '') + '"><span>BƯỚC ' + (i + 1) + '</span><span>' + l + '</span></li>';
        }).join('') + '</ol>' +
        '<p class="chain-explain" aria-live="polite">Bước ' + (step + 1) + ': ' + d.ex[step] + '</p>' +
        '<div class="btn-row" style="margin-top:16px"><button type="button" class="btn btn-dark btn-sm" data-step ' + (step >= 4 ? 'disabled' : '') + '>' + (step >= 4 ? 'Đã đi hết chuỗi tác động' : 'Bước tiếp') + '</button>' +
        '<button type="button" class="btn btn-outline btn-sm" data-reset-chain>Xem lại từ đầu</button></div>';
      $$('[data-dir]', el).forEach(function (b) { b.addEventListener('click', function () { dir = b.getAttribute('data-dir'); step = 0; render(); }); });
      $('[data-step]', el).addEventListener('click', function () { if (step < 4) { step++; render(); $('[data-step]', el).focus(); if (step === 4) explored('chain'); } });
      $('[data-reset-chain]', el).addEventListener('click', function () { step = 0; render(); });
    }
    render();
  }

  function rateSim(el) {
    var debt = +(el.getAttribute('data-debt') || 4000), base = +(el.getAttribute('data-rate') || 10), ebt0 = +(el.getAttribute('data-ebt') || 800);
    el.className = 'cmp cmp-dark';
    var fmt = function (v, d) { return v.toLocaleString('vi-VN', { maximumFractionDigits: d || 0 }); };
    el.innerHTML =
      '<h3>Thử nghiệm: kéo lãi suất, xem lợi nhuận thay đổi</h3>' +
      '<p class="hint mint">Doanh nghiệp bất động sản giả định · số liệu minh hoạ: dư nợ vay ' + fmt(debt) + ' tỷ, lãi suất vay ' + base + '%/năm, lợi nhuận trước thuế ' + fmt(ebt0) + ' tỷ</p>' +
      '<label class="sim-head" for="sim-rate"><span>Thay đổi lãi suất vay</span><span class="sim-val" data-v="dr">0</span></label>' +
      '<input id="sim-rate" type="range" min="-3" max="3" step="0.5" value="0">' +
      '<div class="sim-scale"><span>−3 điểm %</span><span>0</span><span>+3 điểm %</span></div>' +
      '<dl class="sim-stats">' +
      '<div><dt>Lãi suất vay mới</dt><dd data-v="rate"></dd></div>' +
      '<div><dt>Chi phí lãi / năm</dt><dd data-v="int"></dd></div>' +
      '<div><dt>Lợi nhuận trước thuế</dt><dd data-v="ebt"></dd></div>' +
      '<div><dt>So với hiện tại</dt><dd data-v="chg"></dd></div></dl>' +
      '<div class="sim-bars" aria-hidden="true"><div><span>Chi phí lãi</span><span class="track"><span class="fill" data-b="int" style="background:#8cffcc"></span></span></div>' +
      '<div><span>Lợi nhuận</span><span class="track"><span class="fill" data-b="ebt" style="background:#2ad03d"></span></span></div></div>';
    var input = $('input', el);
    function upd() {
      var dr = parseFloat(input.value), rate = base + dr, interest = debt * rate / 100, ebt = ebt0 - debt * dr / 100, chg = (ebt - ebt0) / ebt0 * 100;
      var sign = function (v) { return v > 0 ? '+' : v < 0 ? '−' : ''; };
      $('[data-v=dr]', el).textContent = sign(dr) + fmt(Math.abs(dr), 1) + ' điểm %';
      $('[data-v=rate]', el).textContent = fmt(rate, 1) + '%';
      $('[data-v=int]', el).textContent = fmt(interest) + ' tỷ';
      $('[data-v=ebt]', el).textContent = fmt(ebt) + ' tỷ';
      var c = $('[data-v=chg]', el); c.textContent = sign(chg) + fmt(Math.abs(chg), 1) + '%'; c.style.color = chg > 0 ? '#2ad03d' : '#ffffff';
      var max = Math.max(debt * (base + 3) / 100, ebt0 + debt * 3 / 100);
      $('[data-b=int]', el).style.width = (interest / max * 100) + '%';
      $('[data-b=ebt]', el).style.width = (Math.max(0, ebt) / max * 100) + '%';
      input.setAttribute('aria-valuetext', sign(dr) + Math.abs(dr) + ' điểm phần trăm');
    }
    input.addEventListener('input', upd); upd();
    input.addEventListener('change', function () { explored('sim'); });
  }

  function sectorSort(el) {
    var items = [
      ['Bất động sản', 'down', 'Chi phí vốn của chủ đầu tư tăng và người mua nhà khó vay hơn.'],
      ['Công ty chứng khoán', 'down', 'Thanh khoản thị trường thường giảm, chi phí vốn cho vay ký quỹ tăng.'],
      ['Bảo hiểm', 'up', 'Danh mục đầu tư chủ yếu là tiền gửi và trái phiếu, lợi suất cao hơn giúp tăng thu nhập đầu tư.'],
      ['Doanh nghiệp có nhiều tiền mặt ròng', 'up', 'Thu lãi tiền gửi nhiều hơn trong khi gần như không phải trả lãi vay.'],
      ['Điện, hạ tầng vay nợ lớn', 'down', 'Dư nợ dài hạn lớn khiến chi phí lãi vay tăng mạnh.']
    ];
    var ans = {}, checked = false;
    el.className = 'cmp';
    function render() {
      var right = 0;
      el.innerHTML = '<h3>Bài tập: khi lãi suất tăng, ngành nào hưởng lợi, ngành nào bất lợi?</h3><p class="hint">Chọn cho từng ngành, rồi bấm Kiểm tra.</p>' +
        '<ul class="sort-list">' + items.map(function (it, i) {
          var a = ans[i], ok = a === it[1]; if (ok) right++;
          return '<li><div class="sort-row"><span>' + it[0] + '</span><div class="chips" role="group" aria-label="' + it[0] + '">' +
            '<button type="button" class="chip" data-i="' + i + '" data-a="up" aria-pressed="' + (a === 'up') + '">Hưởng lợi</button>' +
            '<button type="button" class="chip" data-i="' + i + '" data-a="down" aria-pressed="' + (a === 'down') + '">Bất lợi</button></div></div>' +
            (checked && a ? '<p class="sort-fb"><strong>' + (ok ? 'Đúng.' : 'Chưa đúng.') + '</strong> ' + it[2] + '</p>' : '') + '</li>';
        }).join('') + '</ul>' +
        '<div class="sort-foot"><button type="button" class="btn btn-dark btn-sm" data-check>Kiểm tra</button><span class="strong" aria-live="polite">' +
        (checked ? ((Object.keys(ans).length < items.length ? 'Còn ' + (items.length - Object.keys(ans).length) + ' ngành chưa chọn. ' : '') + 'Đúng ' + right + '/' + items.length + '.') : '') + '</span></div>';
      $$('[data-i]', el).forEach(function (b) {
        b.addEventListener('click', function () { ans[+b.getAttribute('data-i')] = b.getAttribute('data-a'); checked = false; render(); el.querySelector('[data-i="' + b.getAttribute('data-i') + '"][data-a="' + b.getAttribute('data-a') + '"]').focus(); });
      });
      $('[data-check]', el).addEventListener('click', function () { checked = true; render(); $('[data-check]', el).focus(); if (Object.keys(ans).length === items.length) explored('sort'); });
    }
    render();
  }

  function liveRate(el) {
    var lockedHere = rank() < RANK.ekyc;
    el.className = 'cmp live-wrap' + (lockedHere ? ' is-blurred' : '');
    var pts = [150, 140, 150, 120, 95, 110, 70, 85, 60, 90, 105, 80, 88];
    var poly = pts.map(function (y, i) { return (i * 700 / (pts.length - 1)).toFixed(0) + ',' + y; }).join(' ');
    el.innerHTML = '<div class="live-inner"><div class="space-between" style="flex-wrap:wrap"><h3>Lãi suất liên ngân hàng qua đêm</h3><span class="xsmall muted">Cập nhật hằng ngày · nguồn dữ liệu DSC</span></div>' +
      '<svg viewBox="0 0 700 200" role="img" aria-label="Biểu đồ minh hoạ lãi suất liên ngân hàng" style="width:100%;height:auto;margin-top:16px">' +
      '<line x1="0" y1="190" x2="700" y2="190" stroke="#272d2b"/><line x1="0" y1="120" x2="700" y2="120" stroke="#8cffcc"/><line x1="0" y1="50" x2="700" y2="50" stroke="#8cffcc"/>' +
      '<polyline points="' + poly + '" fill="none" stroke="#1d4130" stroke-width="3" stroke-linejoin="round"/><circle cx="700" cy="88" r="5" fill="#2ad03d" stroke="#272d2b" stroke-width="2"/></svg>' +
      '<p class="xsmall muted">Bản demo: đường minh hoạ, bản chính thức nối dữ liệu thật.</p></div>' +
      (lockedHere ? '<div class="live-lock"><div><strong>Dữ liệu thị trường dành cho khách hàng đã eKYC</strong><a class="btn btn-primary" href="' + BASE + '/quyen-loi/#mo-tai-khoan">' + (isMember() ? 'Xác thực eKYC' : 'Mở tài khoản') + '</a></div></div>' : '');
  }

  // ---------- glossary page ----------
  var glSearch = $('[data-gl-search]');
  if (glSearch) {
    var items = $$('.gl-item'), letter = 'all';
    var norm = function (s) { return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd'); };
    items.forEach(function (it) { it._s = norm(it.getAttribute('data-search')); });
    function filter() {
      var q = norm(glSearch.value.trim()), n = 0;
      items.forEach(function (it) {
        var ok = (letter === 'all' || it.getAttribute('data-letter') === letter) && (!q || it._s.indexOf(q) > -1);
        it.classList.toggle('is-hidden', !ok); if (ok) n++;
      });
      $('[data-gl-count]').textContent = n + ' thuật ngữ';
      $('[data-gl-empty]').hidden = n > 0;
    }
    glSearch.addEventListener('input', filter);
    function seen(id) { if (id && !S.terms[id]) { S.terms[id] = true; save(); award(); } }
    items.forEach(function (it) { it.addEventListener('click', function () { seen(it.id); }); });
    if (location.hash) seen(location.hash.slice(1));
    $$('[data-letter]', $('[data-letters]')).forEach(function (b) {
      b.addEventListener('click', function () {
        letter = b.getAttribute('data-letter');
        $$('[data-letter]', $('[data-letters]')).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        filter();
      });
    });
    $$('[data-related]').forEach(function (a) {
      a.addEventListener('click', function () { glSearch.value = ''; letter = 'all'; $$('[data-letter]').forEach(function (x) { x.setAttribute('aria-pressed', x.getAttribute('data-letter') === 'all' ? 'true' : 'false'); }); filter(); });
    });
  }

  // ---------- login ----------
  var form = $('[data-login-form]');
  if (form) {
    var pwBtn = $('[data-pw-toggle]'), pw = $('[data-pw]');
    pwBtn.addEventListener('click', function () {
      var show = pw.type === 'password'; pw.type = show ? 'text' : 'password';
      pwBtn.setAttribute('aria-label', show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu');
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      S.tier = form.tier.value; S.account = form.account.value; S.name = S.name || 'Nguyễn Văn A';
      var next = new URLSearchParams(location.search).get('next');
      toastNext('Đăng nhập thành công. Xin chào ' + S.name + '!');
      claimPending(); save();
      location.href = next && next.charAt(0) === '/' ? next : BASE + '/hoc-tap/';
    });
  }

  // ---------- learning page ----------
  if (document.body.getAttribute('data-page') === 'learning' && isMember()) {
    var mods = $$('[data-module-json]').map(function (s) { return JSON.parse(s.textContent); });
    var read = 0, modsDone = 0, certs = 0, contTarget = null;
    var list = $('[data-my-modules]');
    list.innerHTML = mods.map(function (m) {
      var dm = doneMap(m.slug), n = m.articles.filter(function (s) { return dm[s]; }).length;
      read += n; if (n === m.articles.length) modsDone++;
      if (!contTarget && n < m.articles.length) {
        var i = m.articles.findIndex(function (s) { return !dm[s]; });
        contTarget = { url: m.urls[i], title: m.titles[i], mod: m, n: n, i: i };
      }
      var badge = n === m.articles.length ? '<span class="tag" style="background:#2ad03d">Hoàn thành</span>' : n ? '<span class="tag tag-dark">Đang học</span>' : '<span class="tag tag-outline">Chưa bắt đầu</span>';
      return '<li><span class="mm-num">' + m.num + '</span><span class="mm-body"><a href="' + m.url + '">' + esc(m.title) + '</a><span class="bar"><span style="width:' + Math.round(n / m.articles.length * 100) + '%"></span></span></span><span class="small">' + n + '/' + m.articles.length + ' bài viết</span>' + badge + '</li>';
    }).join('');
    var certHtml = Object.keys(S.certs).map(function (k) {
      var c = S.certs[k], m = mods.filter(function (x) { return x.slug === k; })[0]; if (!m) return ''; certs++;
      return '<a class="cert-mini" href="' + m.exam + '#ket-qua"><span class="ico" aria-hidden="true"></span><span><strong>' + esc(m.title) + '</strong><br><span class="xsmall muted">Cấp ' + c.date + ' · ' + c.pct + '%</span></span></a>';
    }).join('');
    if (certHtml) $('[data-certs]').innerHTML = certHtml;
    function stat(k, v) { $$('[data-stat=' + k + ']').forEach(function (el) { el.textContent = v; }); }
    stat('read', read);
    stat('points', balance().toLocaleString('vi-VN'));
    stat('streak', streaks().cur + ' ngày');
    stat('badges', Object.keys(S.badges).length + '/' + BADGES.length);
    renderProfileExtras();
    var sl = $('[data-saved-list]');
    if (sl) {
      var urls = Object.keys(S.saved);
      Object.keys(S.notes).forEach(function (u) { if (urls.indexOf(u) < 0) urls.push(u); });
      urls.sort(function (a, b) { var da = (S.notes[a] || S.saved[a]).d, db = (S.notes[b] || S.saved[b]).d; return da < db ? 1 : -1; });
      sl.innerHTML = urls.length ? urls.map(function (u) {
        var it = S.saved[u] || S.notes[u], n = S.notes[u];
        return '<li><a class="strong" href="' + esc(u) + '">' + esc(it.t) + '</a>' +
          (S.saved[u] ? '<span class="tag tag-outline tag-sm">Đã lưu</span>' : '') +
          (n ? '<p class="small saved-note">' + esc(n.x.length > 220 ? n.x.slice(0, 220) + '…' : n.x) + '</p>' : '') + '</li>';
      }).join('') : '<li class="small muted">Chưa có bài nào. Bấm "Lưu bài" hoặc viết ghi chú ở cuối mỗi bài học.</li>';
    }
    var cc = $('[data-continue]');
    if (contTarget) {
      cc.href = contTarget.url;
      $('[data-continue-title]').textContent = contTarget.title;
      cc.firstElementChild.textContent = (contTarget.n ? 'Tiếp tục học' : 'Bắt đầu học') + ' · ' + contTarget.mod.title + ' · Bài ' + pad(contTarget.i + 1);
      $('[data-continue-fill]').style.width = Math.round(contTarget.n / contTarget.mod.articles.length * 100) + '%';
      $('[data-continue-count]').textContent = contTarget.n + '/' + contTarget.mod.articles.length + ' bài viết';
    } else {
      $('[data-continue-title]').textContent = 'Bạn đã đọc hết các bài viết hiện có';
      cc.href = BASE + '/huan-luyen/';
    }
  }

  // ---------- hồ sơ nhiều tab (Học tập của tôi) ----------
  var TAB_OF = { 'nhiem-vu': 'tong-quan' };   // link cũ trỏ vào một mục bên trong tab
  function initTabs() {
    var bar = $('[data-tabs]'); if (!bar || !isMember()) return;
    var tabs = $$('[data-tab]', bar);
    function show(id, focus) {
      if (!document.getElementById(id) || !$('[data-tab="' + id + '"]', bar)) id = 'tong-quan';
      tabs.forEach(function (t) {
        var on = t.getAttribute('data-tab') === id;
        t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(t.getAttribute('aria-controls')); if (panel) panel.hidden = !on;
        if (on && focus) t.focus();
      });
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { var id = t.getAttribute('data-tab'); show(id); history.replaceState(null, '', '#' + id); });
      t.addEventListener('keydown', function (e) {
        var k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!k) return;
        e.preventDefault(); var n = tabs[(i + k + tabs.length) % tabs.length]; show(n.getAttribute('data-tab'), true); history.replaceState(null, '', '#' + n.getAttribute('data-tab'));
      });
    });
    function fromHash() {
      var h = location.hash.slice(1), id = TAB_OF[h] || h || 'tong-quan';
      show(id);
      if (TAB_OF[h]) { var el = document.getElementById(h); if (el) el.scrollIntoView(); }
    }
    window.addEventListener('hashchange', fromHash); fromHash();
  }
  function renderProfileExtras() {
    // lịch học 35 ngày
    var cal = $('[data-cal]');
    if (cal) {
      var cells = [], learn = 0, now = today();
      for (var i = 34; i >= 0; i--) {
        var d = addDays(now, -i), L = S.days.indexOf(d) >= 0, C = S.checkin.indexOf(d) >= 0, T = (S.trivia[d] || []).length >= 5;
        if (L) learn++;
        var dd = d.split('-');
        cells.push('<li class="cal-day' + (L ? ' is-learn' : '') + (d === now ? ' is-today' : '') + '" title="' + dd[2] + '/' + dd[1] + '">' +
          '<span class="cal-n">' + (+dd[2]) + '</span><span class="cal-marks">' + (C ? '<i class="cal-dot is-ci"></i>' : '') + (T ? '<i class="cal-dot is-tv"></i>' : '') + '</span>' +
          '<span class="sr-only">' + dd[2] + '/' + dd[1] + (L ? ', có học' : '') + (C ? ', điểm danh' : '') + (T ? ', đố vui' : '') + '</span></li>');
      }
      cal.innerHTML = cells.join('');
      var sk = streaks(), sm = $('[data-cal-summary]');
      if (sm) sm.textContent = learn + '/35 ngày có học · chuỗi hiện tại ' + sk.cur + ' ngày · dài nhất ' + sk.best + ' ngày';
    }
    // lịch sử điểm
    var lg = $('[data-pts-log]');
    if (lg) {
      lg.innerHTML = S.log.length ? S.log.slice().reverse().slice(0, 60).map(function (e) {
        return '<li><span class="xsmall muted">' + e.d.split('-').reverse().join('/') + '</span><span>' + esc(e.m) + '</span><strong class="' + (e.n < 0 ? 'is-neg' : '') + '">' + (e.n > 0 ? '+' : '−') + fmtN(Math.abs(e.n)) + '</strong></li>';
      }).join('') : '<li class="small muted">Chưa có điểm nào được ghi. Hoàn thành bài học, nhiệm vụ hoặc đố vui để bắt đầu.</li>';
    }
    var gl = $('[data-my-gifts-lite]'), gs = S.log.filter(function (e) { return e.g; });
    if (gl && gs.length) gl.innerHTML = gs.slice().reverse().map(function (e) { return '<li><strong>' + esc(e.m.replace(/^Đổi quà /, '')) + '</strong><span class="xsmall muted">' + e.d.split('-').reverse().join('/') + ' · ' + fmtN(-e.n) + ' điểm</span></li>'; }).join('');
  }
  if (document.body.getAttribute('data-page') === 'learning') initTabs();

  // ---------- nhiệm vụ sự kiện: dán link bài đăng làm bằng chứng ----------
  $$('[data-ev]').forEach(function (li) {
    var id = li.getAttribute('data-ev'), until = li.getAttribute('data-ev-until'), pts = +li.getAttribute('data-ev-points');
    var hosts = li.getAttribute('data-ev-hosts').split(','), msg = $('[data-ev-msg]', li), form = $('[data-ev-form]', li);
    if (until && today() > until && !S.events[id]) { li.hidden = true; return; }
    function done() { form.hidden = true; li.classList.add('is-done'); msg.innerHTML = '<strong>Đã gửi ✓</strong> · +' + pts + ' điểm. Bản chính thức: DSC duyệt trong 1 ngày làm việc.'; }
    if (isMember() && S.events[id]) done();
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!isMember()) return goLogin();
      var v = $('[data-ev-input]', li).value.trim(), host = '';
      try { host = new URL(v).hostname.replace(/^(www|m)\./, ''); } catch (err) { host = ''; }
      var ok = host && hosts.some(function (h) { return host === h || host.slice(-(h.length + 1)) === '.' + h; });
      if (!ok) { msg.textContent = 'Link chưa đúng. Dán link bài đăng trên: ' + hosts.join(', ') + '.'; return; }
      S.events[id] = { d: today(), url: v };
      addPoints(pts, 'Nhiệm vụ sự kiện: ' + li.querySelector('strong').textContent + ' · +' + pts + ' Điểm DSC');
      done();
    });
  });

  // ---------- tải file cần quyền (kho tài nguyên) ----------
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-require]'); if (!a) return;
    var need = a.getAttribute('data-require'); if (!need || need === 'free' || rank() >= RANK[need]) return;
    e.preventDefault();
    if (!isMember()) { toast('Đăng nhập tài khoản DSC để tải file này.'); setTimeout(goLogin, 900); }
    else { toast('File này dành cho tài khoản đã eKYC.'); }
  });

  // ---------- badge surfaces ----------
  $$('[data-badge-shelf]').forEach(renderShelf);
  var bc = $('[data-badge-count]'); if (bc) bc.textContent = Object.keys(S.badges).length + '/' + BADGES.length + ' đã nhận';
  $$('[data-module-badge]').forEach(function (card) {
    var b = BADGES.filter(function (x) { return x.id === card.getAttribute('data-module-badge'); })[0]; if (!b) return;
    var st = $('[data-module-badge-status]', card), own = owned(b.id), p = progressOf(b);
    if (own) { st.textContent = 'Đã nhận ngày ' + own.date.split('-').reverse().join('/') + '.'; card.classList.add('is-owned'); }
    else if (isMember()) st.textContent = p[0] + '/' + p[1] + ' bài viết · còn ' + (p[1] - p[0]) + ' bài để nhận.';
    else st.textContent = 'Đăng nhập và hoàn thành ' + p[1] + ' bài viết để nhận.';
    $('img', card).classList.toggle('is-locked', !own);
  });
  var ownedEl = $('[data-owned]');
  if (ownedEl) {
    var o = owned(document.body.getAttribute('data-badge'));
    if (o) { ownedEl.hidden = false; ownedEl.textContent = 'Bạn đã nhận huy hiệu này ngày ' + o.date.split('-').reverse().join('/') + '.'; }
  }
  $$('[data-copy-url]').forEach(function (b) {
    b.addEventListener('click', function () {
      var url = b.getAttribute('data-copy-url');
      (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { toast('Đã sao chép liên kết.'); }, function () { toast(url); });
    });
  });
  award();

  // Mascot badges reward completion of the three educational questions.
  $$('[data-mascot-badge-cta]').forEach(function (a) {
    var id = a.getAttribute('data-mascot-badge-cta');
    if (owned(id)) a.textContent = 'Đã mở · Xem lại bài học →';
    else if (S.pending[id]) a.textContent = 'Đã học · Đăng nhập để nhận →';
  });
  var mascotLesson = json('mascot-lesson-data'), lessonForm = $('[data-mascot-lesson]');
  if (mascotLesson && lessonForm) {
    var lessonStatus = $('[data-lesson-status]', lessonForm);
    function lessonDoneStatus() {
      if (!S.mascotLessons[mascotLesson.id]) return;
      lessonStatus.textContent = isMember() ? 'Bạn đã mở huy hiệu này. Có thể ôn lại, điểm chỉ nhận một lần.' : 'Bạn đã học xong! Huy hiệu đang được giữ tạm. Đăng nhập để nhận và lưu điểm.';
    }
    lessonDoneStatus();
    lessonForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var correct = 0;
      $$('[data-lesson-question]', lessonForm).forEach(function (field) {
        var i = +field.getAttribute('data-lesson-question'), chosen = $('input:checked', field);
        var ok = !!chosen && +chosen.value === mascotLesson.answers[i];
        if (ok) correct++;
        field.classList.toggle('is-right', ok); field.classList.toggle('is-wrong', !ok);
        var feedback = $('[data-lesson-feedback]', field); feedback.hidden = false;
        feedback.textContent = (ok ? 'DSóC: Chính xác! ' : 'Khỉ: Mình cùng xem lại nhé. ') + mascotLesson.explains[i];
      });
      if (correct !== mascotLesson.answers.length) {
        lessonStatus.textContent = correct + '/' + mascotLesson.answers.length + ' câu đúng. Xem lời giải rồi thử lại nhé.';
        return;
      }
      S.mascotLessons[mascotLesson.id] = S.mascotLessons[mascotLesson.id] || { date: today() };
      recordDay(); save(); award(); lessonDoneStatus();
      if (ownedEl && owned(mascotLesson.id)) { ownedEl.hidden = false; ownedEl.textContent = 'Bạn đã nhận huy hiệu này ngày ' + owned(mascotLesson.id).date.split('-').reverse().join('/') + '.'; }
      $$('[data-badge-shelf]').forEach(renderShelf);
    });
  }

  // ---------- Điểm DSC: số dư = điểm học + thưởng nhiệm vụ/điểm danh − điểm đã đổi quà ----------
  function fmtN(n) { return Number(n).toLocaleString('vi-VN'); }
  function earned() { return isMember() ? points() + (S.bonus || 0) : 0; }
  function balance() { return Math.max(0, earned() - (S.spent || 0)); }
  function refreshPoints() {
    renderTree();
    $$('[data-points-balance]').forEach(function (el) { el.textContent = fmtN(balance()); });
    $$('[data-points-earned]').forEach(function (el) { el.textContent = fmtN(earned()); });
    $$('[data-points-spent]').forEach(function (el) { el.textContent = fmtN(S.spent || 0); });
    if (isMember()) $$('[data-stat=points]').forEach(function (st) { st.textContent = fmtN(balance()); });
  }
  // lịch sử điểm (chỉ thành viên): nội dung lấy từ câu thông báo, bỏ phần "+N Điểm DSC"
  function logPts(n, m) {
    if (!isMember()) return;
    m = String(m || '').replace(/[:·]?\s*\+?\d+\s*Điểm DSC\.?/g, '').replace(/^\+\d+\s*/, '').replace(/\s*[:·]\s*$/, '').trim() || 'Điểm thưởng';
    S.log.push({ d: today(), n: n, m: m });
    if (S.log.length > 300) S.log = S.log.slice(-300);
  }
  function addPoints(n, msg) { logPts(n, msg); S.bonus = (S.bonus || 0) + n; save(); refreshPoints(); toast(msg || ('+' + n + ' Điểm DSC')); }
  function goLogin() { location.href = BASE + '/dang-nhap/?next=' + encodeURIComponent(location.pathname + location.hash); }

  // ---------- nhiệm vụ hôm nay (làm mới lúc 00:00) ----------
  var MS = json('mission-data') || { daily: [], chest: 0, checkin: [] };
  function daily() {
    var t = today();
    if (!S.daily || S.daily.date !== t) S.daily = { date: t, n: {}, keys: {}, claimed: {}, chest: false };
    return S.daily;
  }
  // kind: read | quiz | demo | forum; key chống đếm trùng (vd. cùng một bài trong ngày)
  function bump(kind, key) {
    var d = daily(), k = kind + ':' + (key || '');
    if (key && d.keys[k]) return;
    if (key) d.keys[k] = true;
    d.n[kind] = (d.n[kind] || 0) + 1;
    save();
    renderMissions();
  }
  function addDays(ds, n) { var p = ds.split('-'), d = new Date(+p[0], +p[1] - 1, +p[2] + n); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function checkinState() {
    var t = today(), list = S.checkin || [], doneToday = list.indexOf(t) >= 0, run = 0;
    var cur = doneToday ? t : addDays(t, -1);
    while (list.indexOf(cur) >= 0) { run++; cur = addDays(cur, -1); }
    var len = MS.checkin.length || 7;
    var filled = doneToday ? ((run - 1) % len) + 1 : run % len;   // số ô đã sáng trong chu kỳ 7 ngày
    return { doneToday: doneToday, filled: filled, next: doneToday ? null : filled, run: run };
  }
  var msRoot = $('[data-missions]');
  function renderMissions() {
    if (!msRoot) return;
    var d = daily(), done = 0, total = 0;
    $$('[data-ms]', msRoot).forEach(function (li) {
      var id = li.getAttribute('data-ms'), kind = li.getAttribute('data-ms-kind'), target = +li.getAttribute('data-ms-target') || 1;
      var n = Math.min(d.n[kind] || 0, target), complete = n >= target, claimed = !!d.claimed[id];
      total++; if (complete) done++;
      $('[data-ms-bar]', li).style.width = Math.round(n / target * 100) + '%';
      $('[data-ms-count]', li).textContent = n + '/' + target;
      li.classList.toggle('is-complete', complete);
      li.classList.toggle('is-claimed', claimed);
      var go = $('[data-ms-go]', li); if (go) go.hidden = complete;
      var cb = $('[data-ms-claim]', li);
      cb.hidden = !complete || claimed;
      cb.textContent = isMember() ? 'Nhận +' + li.getAttribute('data-ms-points') : 'Đăng nhập để nhận';
      $('[data-ms-claimed]', li).hidden = !claimed;
    });
    $('[data-ms-done]', msRoot).textContent = done;
    $('[data-ms-fill]', msRoot).style.width = (total ? Math.round(done / total * 100) : 0) + '%';
    var chest = $('[data-chest-btn]', msRoot), box = $('[data-ms-chest]', msRoot);
    box.classList.toggle('is-ready', done === total && !d.chest);
    box.classList.toggle('is-claimed', !!d.chest);
    if (d.chest) { chest.disabled = true; chest.textContent = 'Đã nhận ✓'; }
    else if (done < total) { chest.disabled = true; chest.textContent = 'Còn ' + (total - done) + ' nhiệm vụ'; }
    else { chest.disabled = false; chest.textContent = isMember() ? 'Nhận hạt +' + MS.chest : 'Đăng nhập để nhận'; }
    var companion = $('[data-mission-companion]', msRoot);
    if (companion) companion.innerHTML = mascotMessage(done === total ? 'dsoc-happy' : 'dsoc', mascotCopy(done === total ? 'missions_done' : 'missions_wait'));
    // điểm danh
    var ci = checkinState();
    $$('[data-ci-day]', msRoot).forEach(function (li, i) {
      li.classList.toggle('is-done', i < ci.filled);
      li.classList.toggle('is-today', i === (ci.doneToday ? ci.filled - 1 : ci.next));
    });
    var cib = $('[data-ci-btn]', msRoot), status = $('[data-ci-status]', msRoot), ciNext = $('[data-ci-next]', msRoot);
    // điểm danh xong → gợi ý ngay đố vui (bước tiếp trong vòng học mỗi ngày)
    if (ciNext) ciNext.hidden = !(ci.doneToday && triviaCount() < 5);
    if (ci.doneToday) {
      cib.disabled = true; cib.textContent = 'Đã điểm danh hôm nay ✓';
      status.textContent = ci.filled === 7 ? 'Đủ 7 ngày điểm danh! Mai bắt đầu vòng mới.' : 'Đã điểm danh ' + ci.filled + '/7 ngày. Quay lại ngày mai để nhận +' + MS.checkin[ci.filled] + '.';
    } else {
      cib.disabled = false;
      cib.textContent = isMember() ? 'Điểm danh hôm nay +' + MS.checkin[ci.next] : 'Đăng nhập để điểm danh';
      status.textContent = !ci.next && S.checkin.length ? mascotCopy('checkin_restart') : ci.next ? 'Đã điểm danh ' + ci.next + ' ngày liền, bỏ một ngày là quay về ngày 1.' : 'Điểm danh mỗi ngày, ngày thứ 7 nhận +' + MS.checkin[6] + '.';
    }
    refreshPoints();
  }
  function msCountdown() {
    var el = msRoot && $('[data-ms-countdown]', msRoot); if (!el) return;
    var now = new Date(), mid = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1), s = Math.max(0, Math.floor((mid - now) / 1000));
    el.textContent = pad(Math.floor(s / 3600)) + ':' + pad(Math.floor(s % 3600 / 60)) + ':' + pad(s % 60);
    if (S.daily && S.daily.date !== today()) renderMissions();   // qua 0h: làm mới
  }
  if (msRoot) {
    $$('[data-ms-claim]', msRoot).forEach(function (b) {
      b.addEventListener('click', function () {
        if (!isMember()) return goLogin();
        var li = b.closest('[data-ms]'), id = li.getAttribute('data-ms'), d = daily();
        if (d.claimed[id] || (d.n[li.getAttribute('data-ms-kind')] || 0) < (+li.getAttribute('data-ms-target') || 1)) { renderMissions(); return; }
        d.claimed[id] = true;
        addPoints(+li.getAttribute('data-ms-points'), 'Nhiệm vụ hoàn thành: +' + li.getAttribute('data-ms-points') + ' Điểm DSC');
        renderMissions();
      });
    });
    $('[data-chest-btn]', msRoot).addEventListener('click', function () {
      if (!isMember()) return goLogin();
      var d = daily(); if (d.chest || !MS.daily.every(function (m) { return (d.n[m.kind] || 0) >= (m.target || 1); })) { renderMissions(); return; }
      d.chest = true;
      addPoints(MS.chest, 'Hốc hạt chốt ngày: +' + MS.chest + ' Điểm DSC. Hẹn gặp lại ngày mai!');
      renderMissions();
    });
    $('[data-ci-btn]', msRoot).addEventListener('click', function () {
      if (!isMember()) return goLogin();
      var ci = checkinState(); if (ci.doneToday) return;
      S.checkin.push(today()); S.checkin.sort();
      addPoints(MS.checkin[ci.next], 'Điểm danh ngày ' + (ci.next + 1) + '/7: +' + MS.checkin[ci.next] + ' Điểm DSC');
      renderMissions();
    });
    renderMissions();
    msCountdown(); setInterval(msCountdown, 1000);
  }
  // trang chủ: dải nhiệm vụ thu gọn (bảng đầy đủ ở /hoc-tap/#nhiem-vu)
  var mini = $('[data-ms-mini]');
  if (mini) {
    var dd = daily(), ci0 = checkinState(), doneN = 0;
    MS.daily.forEach(function (m) { if ((dd.n[m.kind] || 0) >= (m.target || 1)) doneN++; });
    $('[data-mini-done]', mini).textContent = doneN;
    $('[data-mini-fill]', mini).style.width = (MS.daily.length ? Math.round(doneN / MS.daily.length * 100) : 0) + '%';
    var tvN = triviaCount();
    $('[data-mini-trivia]', mini).textContent = tvN >= 5 ? 'Đã chơi ✓ · ' + (S.trivia[today()] || []).filter(Boolean).length + '/5 đúng' : tvN + '/5';
    $('[data-mini-trivia-btn]', mini).hidden = tvN >= 5;
    $('[data-mini-ci]', mini).textContent = ci0.doneToday ? 'Đã điểm danh ✓ · ngày ' + ci0.filled + '/7' : 'Chưa điểm danh · +' + MS.checkin[ci0.next];
    mini.classList.toggle('is-todo', !ci0.doneToday);
  }
  // mở DSC Demo / DSC Forum từ bất kỳ đâu trên site = hoàn thành nhiệm vụ tương ứng
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-eco]');
    if (a) bump(a.getAttribute('data-eco'));
  });

  // ---------- đổi quà ----------
  if (document.body.getAttribute('data-page') === 'rewards') initRewards();
  function initRewards() {
    var pendingId = null;
    var codeForm = $('[data-code-form]'), CODES = json('gift-codes') || [];
    if (codeForm) codeForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = $('[data-code-msg]'), raw = $('[data-code-input]').value.replace(/\s+/g, '').toUpperCase();
      if (!raw) { msg.textContent = 'Nhập mã bạn nhận được.'; return; }
      if (!isMember()) { msg.innerHTML = '<a class="strong" href="' + BASE + '/dang-nhap/?next=' + encodeURIComponent(location.pathname + '#nhap-ma') + '">Đăng nhập</a> để nhận quà từ mã.'; return; }
      if (!(window.crypto && crypto.subtle && window.TextEncoder)) { msg.textContent = 'Trình duyệt chưa hỗ trợ kiểm tra mã. Hãy thử trình duyệt khác.'; return; }
      crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw)).then(function (buf) {
        var h = Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
        var c = CODES.filter(function (x) { return x.h === h; })[0];
        if (!c) { msg.textContent = 'Mã không đúng. Kiểm tra lại chữ và số.'; return; }
        if (c.until && today() > c.until) { msg.textContent = 'Mã này đã hết hạn.'; return; }
        if (S.codes[h]) { msg.textContent = 'Bạn đã dùng mã này rồi.'; return; }
        S.codes[h] = today();
        addPoints(c.points, '+' + c.points + ' Điểm DSC từ mã quà');
        msg.innerHTML = '<strong>Nhận thành công +' + c.points + ' Điểm DSC.</strong> ' + esc(c.note || '');
        $('[data-code-input]').value = '';
        renderGifts();
      });
    });
    function renderGifts() {
      $$('[data-gift]').forEach(function (card) {
        var id = card.getAttribute('data-gift'), cost = +card.getAttribute('data-cost'), need = card.getAttribute('data-need');
        var limit = +card.getAttribute('data-limit'), count = (S.gifts[id] || []).length;
        var btn = $('[data-gift-btn]', card), note = $('[data-gift-note]', card), mode, label, msg = '';
        if (!isMember()) { mode = 'login'; label = 'Đăng nhập để đổi'; }
        else if (limit && count >= limit) { mode = 'none'; label = 'Đã đổi ✓'; msg = 'Mỗi tài khoản đổi tối đa ' + limit + ' lần.'; }
        else if (rank() < RANK[need]) { mode = 'ekyc'; label = 'Xác thực eKYC để đổi'; msg = 'Quà hiện vật cần eKYC để DSC giao đúng người.'; }
        else if (balance() < cost) { mode = 'none'; label = 'Còn thiếu ' + fmtN(cost - balance()) + ' điểm'; msg = 'Làm nhiệm vụ hôm nay để tích thêm điểm.'; }
        else if (pendingId === id) { mode = 'confirm'; label = 'Xác nhận đổi · −' + fmtN(cost) + ' điểm'; msg = 'Bấm lần nữa để xác nhận.'; }
        else { mode = 'redeem'; label = 'Đổi quà'; }
        btn.setAttribute('data-mode', mode);
        btn.textContent = label;
        btn.disabled = mode === 'none';
        btn.classList.toggle('btn-primary', mode === 'confirm' || mode === 'redeem');
        btn.classList.toggle('btn-dark', !(mode === 'confirm' || mode === 'redeem'));
        card.classList.toggle('is-affordable', mode === 'redeem' || mode === 'confirm');
        card.classList.toggle('is-owned', limit > 0 && count >= limit);
        note.textContent = msg;
      });
      var list = $('[data-my-gifts]');
      if (list) {
        var rows = [];
        $$('[data-gift]').forEach(function (card) {
          (S.gifts[card.getAttribute('data-gift')] || []).forEach(function (dt) {
            rows.push('<li><strong>' + esc(card.getAttribute('data-name')) + '</strong> · <span class="small">đổi ngày ' + dt.split('-').reverse().join('/') +
              (card.getAttribute('data-kind') === 'physical' ? ' · đang chờ xác nhận địa chỉ giao' : ' · đã kích hoạt') + '</span></li>');
          });
        });
        list.innerHTML = rows.length ? rows.join('') : '<li class="small muted">Bạn chưa đổi quà nào.</li>';
      }
      refreshPoints();
    }
    $$('[data-gift-btn]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var card = btn.closest('[data-gift]'), id = card.getAttribute('data-gift'), mode = btn.getAttribute('data-mode');
        if (mode === 'login') return goLogin();
        if (mode === 'ekyc') { location.href = BASE + '/quyen-loi/#mo-tai-khoan'; return; }
        if (mode === 'redeem') { pendingId = id; renderGifts(); btn.focus(); return; }
        if (mode !== 'confirm') return;
        var cost = +card.getAttribute('data-cost');
        if (balance() < cost) { pendingId = null; renderGifts(); return; }
        S.spent = (S.spent || 0) + cost;
        S.gifts[id] = (S.gifts[id] || []).concat([today()]);
        S.log.push({ d: today(), n: -cost, m: 'Đổi quà "' + card.getAttribute('data-name') + '"', g: 1 });
        pendingId = null; save(); renderGifts();
        toast(card.getAttribute('data-kind') === 'physical'
          ? 'Đã đổi "' + card.getAttribute('data-name') + '". Bản chính thức: DSC sẽ liên hệ xác nhận địa chỉ giao quà.'
          : 'Đã đổi "' + card.getAttribute('data-name') + '". Quà đã được thêm vào tài khoản.');
      });
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && pendingId) { pendingId = null; renderGifts(); } });
    renderGifts();
  }

  // ---------- đố vui tài chính mỗi ngày ----------
  function triviaCount() { return (S.trivia[today()] || []).length; }
  if (document.body.getAttribute('data-page') === 'trivia') initTrivia();
  function initTrivia() {
    var root = $('[data-trivia]'), bank = json('trivia-bank') || [], N = 5, PTS = 3, day = today();
    if (!root || bank.length < N) return;
    // cùng một ngày → cùng bộ câu cho mọi người (xáo theo ngày)
    var seed = 0; for (var i = 0; i < day.length; i++) seed = (seed * 31 + day.charCodeAt(i)) >>> 0;
    function rnd() { seed = (seed + 0x6D2B79F5) >>> 0; var t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
    var idx = bank.map(function (_, k) { return k; });
    for (var j = idx.length - 1; j > 0; j--) { var r = Math.floor(rnd() * (j + 1)), tmp = idx[j]; idx[j] = idx[r]; idx[r] = tmp; }
    var qs = idx.slice(0, N).map(function (k) { return bank[k]; });
    var res = (S.trivia[day] || []).slice(), cur = res.length, picked = null;
    var dd = day.split('-'), label = dd[2] + '/' + dd[1];
    function shareText() {
      var score = res.filter(Boolean).length;
      return 'Đố vui Tài Chính Số ' + label + ': ' + score + '/' + N + '\n' + res.map(function (x) { return x ? '🟩' : '🟥'; }).join('') + '\n' + location.href;
    }
    function render() {
      if (cur >= N) return renderEnd();
      var q = qs[cur], done = picked !== null;
      root.innerHTML =
        '<div class="sv-steps" aria-hidden="true">' + qs.map(function (_, k) { return '<span class="' + (k < cur || (k === cur && done) ? 'on' + (res[k] === 0 ? ' tv-miss' : '') : '') + '"></span>'; }).join('') + '</div>' +
        '<p class="sv-count">Câu ' + (cur + 1) + ' / ' + N + ' · Đố vui ' + label + '</p>' +
        '<h2 class="h3 tv-q" tabindex="-1">' + esc(q.q) + '</h2>' +
        '<div class="quiz-opts tv-opts">' + q.o.map(function (o, k) {
          var cls = done ? (k === q.a ? ' is-right' : (k === picked ? ' is-wrong' : '')) : '';
          return '<button type="button" class="quiz-opt' + cls + '" data-o="' + k + '"' + (done ? ' disabled' : '') + '>' + esc(o) + '</button>';
        }).join('') + '</div>' +
        (done ? '<div class="tv-fb"><p><strong>' + (picked === q.a ? 'Chính xác!' + (isMember() ? ' +' + PTS + ' điểm.' : '') : 'Chưa đúng.') + '</strong> ' + esc(q.e) + '</p>' +
          '<p class="small">Câu hỏi từ bài <a class="strong" href="' + q.u + '">' + esc(q.t) + '</a></p>' +
          '<button type="button" class="btn btn-primary" data-tv-next>' + (cur + 1 < N ? 'Câu tiếp theo' : 'Xem kết quả') + '</button></div>' : '');
      $$('[data-o]', root).forEach(function (b) {
        b.addEventListener('click', function () {
          picked = +b.getAttribute('data-o');
          var ok = picked === q.a ? 1 : 0;
          res.push(ok); S.trivia[day] = res.slice(); save();
          if (ok && isMember()) addPoints(PTS, 'Đúng rồi · +' + PTS + ' Điểm DSC');
          if (res.length >= N) { recordDay(); award(); }
          render(); var nb = $('[data-tv-next]', root); if (nb) nb.focus();
        });
      });
      var nb = $('[data-tv-next]', root);
      if (nb) nb.addEventListener('click', function () { cur++; picked = null; render(); var h = $('.tv-q', root); if (h) h.focus(); });
    }
    function renderEnd() {
      var score = res.filter(Boolean).length, now = new Date(), mid = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      var left = Math.max(0, mid - now), hh = Math.floor(left / 36e5), mm = Math.floor(left % 36e5 / 6e4);
      var wrong = qs.filter(function (_, k) { return !res[k]; });
      root.innerHTML =
        '<p class="sv-count">Kết quả đố vui ' + label + '</p>' +
        '<p class="tv-score">' + score + '<span>/' + N + '</span></p>' +
        '<p class="tv-row" aria-label="' + score + ' câu đúng trên ' + N + '">' + res.map(function (x) { return '<span class="' + (x ? 'is-ok' : 'is-no') + '"></span>'; }).join('') + '</p>' +
        '<p>' + (score === N ? 'Tuyệt đối! Bạn nắm chắc kiến thức nền.' : score >= 3 ? 'Khá lắm. Đọc lại các bài bên dưới để lần sau đúng hết.' : 'Không sao, đọc lại các bài bên dưới rồi mai thử tiếp nhé.') +
        (isMember() ? ' Bạn nhận <strong>+' + score * PTS + ' Điểm DSC</strong> hôm nay.' : ' <a class="strong" href="' + BASE + '/dang-nhap/?next=' + encodeURIComponent(location.pathname) + '">Đăng nhập</a> để lần sau nhận điểm.') + '</p>' +
        '<div class="btn-row"><button type="button" class="btn btn-primary" data-tv-share>Chia sẻ kết quả</button>' +
        (isMember() ? '<a class="btn btn-outline" href="' + BASE + '/hoc-tap/#nhiem-vu">Làm nhiệm vụ hôm nay</a>' : '') + '</div>' +
        // chưa có lộ trình (khách mới, người tới từ link chia sẻ) → mời làm khảo sát
        (!(S.survey && S.survey.paths) ? '<a class="survey-banner survey-banner-sm tv-next" href="' + BASE + '/tim-lo-trinh/"><span class="survey-banner-copy">' +
          '<span class="eyebrow">Muốn hiểu chắc hơn?</span><strong>Trả lời 4 câu để nhận lộ trình học phù hợp với bạn, bắt đầu từ bài miễn phí</strong></span>' +
          '<span class="btn btn-primary btn-sm">Tìm lộ trình</span></a>' : '') +
        '<p class="small muted">Bộ câu mới sau ' + hh + ' giờ ' + pad(mm) + ' phút.</p>' +
        (wrong.length ? '<h3 class="h4 tv-review">Đọc lại để nhớ lâu</h3><ul class="link-list">' + wrong.map(function (q) {
          return '<li><a href="' + q.u + '">' + esc(q.t) + '</a><span class="small muted">' + esc(q.q) + '</span></li>';
        }).join('') + '</ul>' : '');
      $('[data-tv-share]', root).addEventListener('click', function () {
        var text = shareText();
        if (navigator.share) { navigator.share({ title: 'Đố vui Tài Chính Số', text: text }).catch(function () {}); return; }
        (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { toast('Đã sao chép kết quả, dán vào Facebook, Zalo hay Threads nhé.'); }, function () { toast(text); });
      });
    }
    render();
  }
  // nút "Chơi ngay" ở khối nhiệm vụ: đã chơi hôm nay thì báo
  $$('[data-trivia-cta]').forEach(function (b) { if ((S.trivia[today()] || []).length >= 5) b.textContent = 'Đã chơi ✓'; });

  // ---------- trò chơi tình huống (/tro-choi/) ----------
  // Kịch bản: content/tro-choi/<slug>.yaml (xem ghi chú khung chung ở mot-nam-lam-thong-doc.yaml)
  function gameRec(slug) { S.games[slug] = S.games[slug] || { plays: 0, best: 0, all: false, last: '' }; return S.games[slug]; }
  function weekKey() {
    var d = new Date(), t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())), day = t.getUTCDay() || 7;
    t.setUTCDate(t.getUTCDate() + 4 - day);
    var y = t.getUTCFullYear();
    return y + '-W' + pad(Math.ceil(((t - Date.UTC(y, 0, 1)) / 864e5 + 1) / 7));
  }
  if (document.body.getAttribute('data-page') === 'games') {
    $$('[data-game-card]').forEach(function (card) {
      var r = S.games[card.getAttribute('data-game-card')], st = $('[data-game-status]', card);
      if (!r || !r.plays || !st) return;
      var wk = r.week && r.week.key === weekKey() && r.week.score ? ' · Tuần này: ' + fmtN(r.week.score) : '';
      st.textContent = (r.score ? 'Kỷ lục ' + fmtN(r.score) + ' điểm' : 'Đã chơi ' + r.plays + ' lần') + wk;
    });
  }
  // ---------- bảng xếp hạng trò chơi (Supabase, cấu hình ở content/site.yaml › leaderboard; cài bảng: docs/bang-xep-hang-supabase.sql) ----------
  var LB = json('lb-config') || {};
  var LV_NAME = { de: 'Dễ', thuong: 'Thường', kho: 'Khó' };
  function lbOn() { return !!(LB.url && LB.anon_key && window.fetch); }
  function lbClient() {
    if (!S.lbId) {
      S.lbId = window.crypto && crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); });
      save();
    }
    return S.lbId;
  }
  function lbReq(path, opt) {
    opt = opt || {};
    var h = { apikey: LB.anon_key, Authorization: 'Bearer ' + LB.anon_key };
    Object.keys(opt.headers || {}).forEach(function (k) { h[k] = opt.headers[k]; });
    return fetch(LB.url.replace(/\/$/, '') + '/rest/v1/' + path, { method: opt.method || 'GET', headers: h, body: opt.body })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r; });
  }
  // board: 'week' (thử thách tuần này, cùng kịch bản) | '30d' (điểm cao nhất 30 ngày qua, mọi chế độ)
  function lbQuery(game, board, school) {
    return 'game=eq.' + encodeURIComponent(game) + (board === 'week' ? '&period=eq.' + weekKey() : '') +
      (school ? '&school=ilike.' + encodeURIComponent('*' + school.replace(/[*,()]/g, ' ') + '*') : '');
  }
  function lbTop(game, board, n, school) {
    return lbReq((board === 'week' ? 'game_best_week' : 'game_best_30d') + '?select=nickname,school,score,title,level&order=score.desc,created_at.asc&limit=' + n + '&' + lbQuery(game, board, school))
      .then(function (r) { return r.json(); });
  }
  function lbRank(game, board, score) {
    return lbReq((board === 'week' ? 'game_best_week' : 'game_best_30d') + '?select=score&limit=1&score=gt.' + score + '&' + lbQuery(game, board), { headers: { Prefer: 'count=exact' } })
      .then(function (r) { var m = /\/(\d+)$/.exec(r.headers.get('content-range') || ''); return m ? +m[1] + 1 : null; });
  }
  function lbSend(e) {
    return lbReq('game_scores', { method: 'POST', headers: { 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify(e) });
  }
  function lbTable(rows, hi) {
    if (!rows.length) return '<p class="small muted">Chưa có ai trên bảng. Hãy là người đầu tiên!</p>';
    return '<ol class="lb-table">' + rows.map(function (r, i) {
      var me = hi && r.nickname === hi;
      return '<li class="' + (me ? 'is-me' : '') + (i < 3 ? ' is-top' : '') + '"><span class="lb-rank">' + (i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1) + '</span>' +
        '<span class="lb-who"><strong>' + esc(r.nickname) + (me ? ' (bạn)' : '') + '</strong><span class="xsmall muted">' + esc([r.school, r.title, LV_NAME[r.level] ? 'Mức ' + LV_NAME[r.level] : ''].filter(Boolean).join(' · ')) + '</span></span>' +
        '<span class="lb-score">' + fmtN(r.score) + '</span></li>';
    }).join('') + '</ol>';
  }
  function lbOff(rec) {
    return '<p class="small muted">Bảng xếp hạng chung sẽ mở khi website kết nối máy chủ lưu điểm.' + (rec && rec.score ? ' Kỷ lục của bạn hiện là <strong>' + fmtN(rec.score) + ' điểm</strong>.' : '') + '</p>';
  }
  // khối bảng xếp hạng nhỏ (màn bắt đầu của game)
  function lbMini(box, game, rec) {
    if (!box) return;
    if (!lbOn()) { box.innerHTML = '<h3 class="h4">Bảng xếp hạng tuần này</h3>' + lbOff(rec); return; }
    box.innerHTML = '<h3 class="h4">Bảng xếp hạng tuần này</h3><p class="small muted">Đang tải…</p>';
    lbTop(game, 'week', 5).then(function (rows) {
      box.innerHTML = '<h3 class="h4">Bảng xếp hạng tuần này</h3>' + lbTable(rows, S.lbName) + '<p class="small"><a class="strong" href="' + BASE + '/tro-choi/bang-xep-hang/?game=' + game + '">Xem đầy đủ, lọc theo trường</a></p>';
    }, function () { box.innerHTML = '<h3 class="h4">Bảng xếp hạng tuần này</h3><p class="small muted">Chưa tải được bảng xếp hạng, thử lại sau nhé.</p>'; });
  }
  // khối gửi điểm (màn kết quả)
  function lbSubmitBox(box, entry, rec) {
    if (!box) return;
    var board = entry.mode === 'week' ? 'week' : '30d', label = board === 'week' ? 'bảng xếp hạng thử thách tuần' : 'bảng xếp hạng 30 ngày';
    if (!lbOn()) { box.innerHTML = '<h3 class="h4">Bảng xếp hạng</h3>' + lbOff(rec); return; }
    var showBoard = function (msg) {
      lbTop(entry.game, board, 10).then(function (rows) {
        box.innerHTML = '<h3 class="h4">' + (board === 'week' ? 'Bảng xếp hạng tuần này' : 'Bảng xếp hạng 30 ngày') + '</h3>' + (msg || '') + lbTable(rows, S.lbName) +
          '<p class="small"><a class="strong" href="' + BASE + '/tro-choi/bang-xep-hang/?game=' + entry.game + '">Xem đầy đủ</a></p>';
      }, function () { box.innerHTML = '<p class="small muted">Chưa tải được bảng xếp hạng.</p>'; });
    };
    box.innerHTML = '<h3 class="h4">Gửi điểm lên ' + label + '</h3>' +
      '<form class="lb-form" novalidate><label class="small strong">Tên hiển thị <input name="nick" maxlength="24" required value="' + esc(S.lbName || '') + '" placeholder="VD: Khỉ Lướt 2k6"></label>' +
      '<label class="small strong">Trường, lớp hoặc công ty (tuỳ chọn) <input name="school" maxlength="60" value="' + esc(S.lbSchool || '') + '" placeholder="VD: THPT Lê Hồng Phong"></label>' +
      '<p class="xsmall muted">Tên hiển thị công khai trên bảng xếp hạng. Không cần dùng tên thật.</p>' +
      '<div class="btn-row"><button type="submit" class="btn btn-primary">Gửi ' + fmtN(entry.score) + ' điểm</button><button type="button" class="btn btn-outline" data-lb-view>Chỉ xem bảng</button></div><p class="small lb-msg" aria-live="polite"></p></form>';
    var f = $('form', box), msg = $('.lb-msg', box);
    $('[data-lb-view]', box).addEventListener('click', function () { showBoard(); });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var nick = f.elements.nick.value.replace(/\s+/g, ' ').trim(), school = f.elements.school.value.replace(/\s+/g, ' ').trim();
      if (nick.length < 2) { msg.textContent = 'Tên hiển thị cần ít nhất 2 ký tự.'; f.elements.nick.focus(); return; }
      S.lbName = nick; S.lbSchool = school; save();
      f.querySelector('[type=submit]').disabled = true; msg.textContent = 'Đang gửi…';
      var row = { game: entry.game, mode: entry.mode, period: weekKey(), level: entry.level, score: entry.score, title: entry.title || null, nickname: nick, school: school || null, client_id: lbClient() };
      lbSend(row).then(function () { return lbRank(entry.game, board, entry.score); }).then(function (rank) {
        showBoard('<p class="gm-unlock">Đã gửi! Bạn đang đứng <strong>hạng ' + (rank || '?') + '</strong>' + (board === 'week' ? ' tuần này' : ' trong 30 ngày qua') + '.</p>');
      }, function () { f.querySelector('[type=submit]').disabled = false; msg.textContent = 'Chưa gửi được (mạng hoặc gửi quá nhiều lần trong ngày). Thử lại sau nhé.'; });
    });
  }
  // trang /tro-choi/bang-xep-hang/
  if (document.body.getAttribute('data-page') === 'leaderboard') initLeaderboardPage();
  function initLeaderboardPage() {
    var root = $('[data-lb-page]'), games = json('lb-games') || [];
    if (!root || !games.length) return;
    var q = /[?&]game=([a-z0-9-]+)/.exec(location.search), game = q && games.some(function (g) { return g.slug === q[1]; }) ? q[1] : games[0].slug, board = 'week', school = '';
    function draw() {
      $$('[data-lb-game]', root).forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-lb-game') === game)); });
      $$('[data-lb-board]', root).forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-lb-board') === board)); });
      var out = $('[data-lb-out]', root), rec = S.games[game], g = games.filter(function (x) { return x.slug === game; })[0];
      var mine = rec && rec.score ? '<p class="small">Kỷ lục của bạn ở game này: <strong>' + fmtN(rec.score) + ' điểm</strong>. <a class="strong" href="' + g.url + '">Chơi tiếp</a></p>' : '<p class="small"><a class="strong" href="' + g.url + '">Chơi "' + esc(g.title) + '"</a> để có tên trên bảng.</p>';
      if (!lbOn()) { out.innerHTML = lbOff(rec) + mine; return; }
      out.innerHTML = '<p class="small muted">Đang tải…</p>';
      lbTop(game, board, 20, school).then(function (rows) {
        out.innerHTML = '<p class="small muted">' + (board === 'week' ? 'Tuần ' + weekKey().split('-W')[1] + ': mọi người chơi cùng một kịch bản ở mức Thường. Mỗi người tính lần cao nhất.' : 'Điểm cao nhất của mỗi người trong 30 ngày qua, mọi chế độ chơi.') + '</p>' + lbTable(rows, S.lbName) + mine;
      }, function () { out.innerHTML = '<p class="small muted">Chưa tải được bảng xếp hạng, thử lại sau nhé.</p>' + mine; });
    }
    $$('[data-lb-game]', root).forEach(function (b) { b.addEventListener('click', function () { game = b.getAttribute('data-lb-game'); draw(); }); });
    $$('[data-lb-board]', root).forEach(function (b) { b.addEventListener('click', function () { board = b.getAttribute('data-lb-board'); draw(); }); });
    var sf = $('[data-lb-school]', root), t = null;
    if (sf) sf.addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { school = sf.value.trim(); draw(); }, 400); });
    draw();
  }
  if (document.body.getAttribute('data-page') === 'game') initGame();
  function initGame() {
    var G = json('game-data'), root = $('[data-game]');
    if (!G || !root) return;
    var STAT = {}, steps = G.steps, run = null, timerId = null;
    var LV = G.levels || [{ id: 'thuong', name: 'Thường', help: 1 }], REC = gameRec(G.slug);
    var REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var WHO = { dsoc: ['dsoc-explain', 'DSóC'], khi: ['khi-think', 'Khỉ'] };
    var PHONE = { sms: 'Tin nhắn SMS', chat: 'Tin nhắn mới', call: 'Cuộc gọi đến' };
    G.stats.forEach(function (s) { STAT[s.id] = s; });
    function lvById(id) { return LV.filter(function (l) { return l.id === id; })[0]; }
    function unlocked(l) {
      if (!l.unlock) return true;
      var b = (REC.lvBest || {})[l.unlock.level];
      return b != null && b >= l.unlock.goals;
    }
    // game có đồng hồ thì cho chơi tập (không giờ); người mới chơi lần đầu được bật sẵn
    var TIMED = steps.some(function (st) { return st.timer || st.speed; }), practice = TIMED && !REC.plays;
    var pickLv = REC.lv && lvById(REC.lv) && unlocked(lvById(REC.lv)) ? REC.lv : (lvById('thuong') || LV[0]).id;

    // ---- số ngẫu nhiên theo seed: cùng seed (thử thách tuần, link thách bạn) → cùng kịch bản, cùng vận may
    function rngFrom(seed) {
      var s = seed >>> 0;
      return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    }
    function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

    // ---- âm thanh ngắn (tắt được, nhớ lựa chọn)
    var actx = null;
    function beep(kind) {
      if (S.gameMute) return;
      try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
      var seq = { good: [[660, .08], [880, .12]], bad: [[300, .12], [220, .18]], tick: [[1000, .04]], dice: [[440, .05], [550, .05], [660, .08]], win: [[523, .1], [659, .1], [784, .1], [1047, .3]], lose: [[392, .15], [330, .15], [262, .3]] }[kind];
      var t = actx.currentTime;
      seq.forEach(function (n) {
        var o = actx.createOscillator(), g = actx.createGain();
        o.type = 'triangle'; o.frequency.value = n[0];
        g.gain.setValueAtTime(.07, t); g.gain.exponentialRampToValueAtTime(.001, t + n[1]);
        o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + n[1] + .02); t += n[1] * .9;
      });
    }

    function num(v, dec) { return Number(v).toLocaleString('vi-VN', { minimumFractionDigits: dec || 0, maximumFractionDigits: dec || 0 }); }
    function fmt(s, v) {
      if (s.fmt === 'vnd') return num(v) + 'đ';
      if (s.fmt === 'pct') return num(v, s.dec) + '%';
      if (s.fmt === 'bar') return num(v) + '/' + s.max;
      return num(v, s.dec) + (s.unit || '');
    }
    function fmtDelta(s, d) {
      var sign = d > 0 ? '+' : '−', a = Math.abs(d);
      if (s.fmt === 'vnd') return sign + num(a) + 'đ';
      if (s.fmt === 'pct') return sign + num(a, s.dec) + ' điểm';
      if (s.fmt === 'bar') return sign + num(a);
      return sign + num(a, s.dec) + (s.unit || '');
    }
    function tone(s, d) { if (!d || s.neutral) return ''; return (d > 0) === (s.bad === 'up') ? ' is-bad' : ' is-good'; }
    function tidy(v) { return Math.round(v * 100) / 100; }

    // ---- áp dụng thay đổi. Mức Khó: thay đổi bất lợi nhân hệ số harder.
    // Chỉ số có min + overflow (tiền → nợ) không xuống dưới min, phần thiếu thành nợ.
    function apply(fx, delta) {
      Object.keys(fx || {}).forEach(function (k) {
        var d = fx[k], h = run.level.harder && run.level.harder[k];
        if (h && tone(STAT[k], d) === ' is-bad') d = STAT[k].fmt === 'vnd' ? Math.round(d * h / 1000) * 1000 : tidy(d * h);
        add(k, d, delta);
      });
    }
    function add(k, d, delta) {
      var s = STAT[k], v = run.v;
      v[k] = tidy(v[k] + d);
      if (s.fmt === 'bar') v[k] = Math.max(0, Math.min(s.max, v[k]));
      var real = d;
      if (s.min != null && v[k] < s.min) {
        var short = s.min - v[k]; v[k] = s.min; real = d + short;
        if (s.overflow) { add(s.overflow, short, delta); run.borrowed += short; }
      }
      delta[k] = tidy((delta[k] || 0) + real);
    }
    function shortfall(fx) {
      var miss = 0;
      Object.keys(fx || {}).forEach(function (k) {
        var s = STAT[k];
        if (s.min != null && s.overflow && fx[k] < 0 && run.v[k] + fx[k] < s.min) miss += s.min - (run.v[k] + fx[k]);
      });
      return miss;
    }
    function failed() { return G.stats.some(function (s) { return (s.fail_at != null && run.v[s.id] <= s.fail_at) || (s.fail_above != null && run.v[s.id] >= s.fail_above); }); }
    function lowStat(s, v) { return s.fmt === 'bar' && (s.bad === 'up' ? v >= s.max * .75 : v <= s.max * .25); }
    function goalMet(g) { var v = run.v[g.stat]; return g.max != null ? v <= g.max : v >= g.min; }
    function goalsNow() { return G.goals.filter(goalMet).length; }
    function flagsOk(st) { return !(st.need && !run.flags[st.need]) && !(st.not && run.flags[st.not]); }
    function goalOf(id) { return G.goals.filter(function (g) { return g.stat === id; })[0]; }
    // điểm: số mục tiêu × goal + Σ (chỉ số − from) × per, nhân hệ số cấp độ; thua sớm = 0
    function computeScore(met) {
      if (run.failed) return 0;   // thua sớm (kiệt sức, bị khởi tố) thì không có điểm
      var sc = G.score || { goal: 100, terms: [] }, raw = (sc.base || 0) + met * (sc.goal || 0);
      (sc.terms || []).forEach(function (t) { var x = (run.v[t.stat] - (t.from || 0)) * t.per; raw += t.cap ? Math.max(-t.cap, Math.min(t.cap, x)) : x; });
      return Math.max(0, Math.round(raw * (run.level.mult || 1)));
    }
    // kịch bản của một ván: lọc theo vai và cấp độ, rút 1 bước mỗi slot, tung xúc xắc cho bước có chance
    function buildPlan(role, level, rnd) {
      var ok = function (st) { return (!st.roles || (role && st.roles.indexOf(role.id) >= 0)) && (!st.levels || st.levels.indexOf(level.id) >= 0); };
      var slots = {}, pick = {}, plan = [];
      steps.forEach(function (st, i) { if (ok(st) && st.slot) (slots[st.slot] = slots[st.slot] || []).push(i); });
      Object.keys(slots).sort().forEach(function (k) { pick[k] = slots[k][Math.floor(rnd() * slots[k].length)]; });
      steps.forEach(function (st, i) {
        if (!ok(st) || (st.slot && pick[st.slot] !== i)) return;
        if (st.chance != null && st.chance < 1 && rnd() >= st.chance) return;
        plan.push(i);
      });
      return plan;
    }
    function moodLevel() {
      if (!G.mood) return null;
      var v = G.mood.stat === 'goals' ? goalsNow() : run.v[G.mood.stat];
      return G.mood.levels.filter(function (l) { return v >= l.min; })[0] || G.mood.levels[G.mood.levels.length - 1];
    }
    function pickTitle(met) {
      var ts = G.titles || [];
      for (var i = 0; i < ts.length; i++) {
        var c = ts[i].if || {}, ok = true;
        if (c.failed) ok = run.failed;
        if (c.flag) ok = ok && !!run.flags[c.flag];
        if (c.goals != null) ok = ok && !run.failed && met >= c.goals;
        if (c.stat) ok = ok && (c.min == null || run.v[c.stat] >= c.min) && (c.max == null || run.v[c.stat] <= c.max);
        if (ok) return { t: ts[i], i: i };
      }
      return null;
    }

    // ---- các mảnh giao diện
    function hud(delta, prev) {
      return '<dl class="gm-hud">' + G.stats.map(function (s) {
        var v = run.v[s.id], d = delta && delta[s.id], g = goalOf(s.id), off = g && !goalMet(g);
        var from = prev && prev[s.id] != null && prev[s.id] !== v ? ' data-from="' + prev[s.id] + '" data-to="' + v + '" data-stat="' + s.id + '"' : '';
        var bowl = s.id === 'pho' && G.start ? '<span class="gm-bowl" aria-hidden="true" style="--bowl:' + Math.min(1.6, 1 + (v / G.start.pho - 1) * 6).toFixed(2) + '"></span>' : '';
        return '<div class="gm-stat' + (lowStat(s, v) ? ' is-low' : '') + (off ? ' is-off' : '') + '"><dt>' + esc(s.label) + '</dt><dd>' + bowl + '<strong' + from + '>' + fmt(s, v) + '</strong>' +
          (d ? '<span class="gm-delta' + tone(s, d) + '">' + fmtDelta(s, d) + '</span>' : '') + '</dd>' +
          (s.fmt === 'bar' ? '<span class="bar bar-thin' + (s.bad === 'up' ? ' bar-risk' : '') + '" aria-hidden="true"><span style="width:' + Math.round(v / s.max * 100) + '%"></span></span>' : '') +
          (g ? '<span class="gm-target xsmall">' + (off ? '✗ ' : '✓ ') + 'Mục tiêu ' + (g.max != null ? '≤ ' + fmt(s, g.max) : '≥ ' + fmt(s, g.min)) + '</span>' : '') + '</div>';
      }).join('') + '</dl>';
    }
    function countUp() {
      if (REDUCED) return;
      $$('[data-from]', root).forEach(function (el) {
        var s = STAT[el.getAttribute('data-stat')], a = +el.getAttribute('data-from'), b = +el.getAttribute('data-to'), t0 = null;
        function frame(ts) {
          if (!t0) t0 = ts;
          var p = Math.min(1, (ts - t0) / 600), e = 1 - Math.pow(1 - p, 3), v = a + (b - a) * e;
          el.textContent = fmt(s, s.fmt === 'pct' ? tidy(v) : Math.round(v));
          if (p < 1) requestAnimationFrame(frame); else el.textContent = fmt(s, b);
        }
        requestAnimationFrame(frame);
      });
    }
    function chips(fx) {
      var ks = Object.keys(fx || {}).filter(function (k) { return fx[k]; });
      return ks.length ? '<span class="gm-chips">' + ks.map(function (k) { return '<span class="gm-chip' + tone(STAT[k], fx[k]) + '">' + esc(STAT[k].label) + ' ' + fmtDelta(STAT[k], fx[k]) + '</span>'; }).join('') + '</span>' : '<span class="gm-chips"><span class="gm-chip">Không đổi</span></span>';
    }
    function say(who, note) {
      if (!note) return '';
      var w = WHO[who] || WHO.dsoc;
      return mascotMessage(w[0], w[1] + ': ' + note);
    }
    function phone(p) {
      return '<div class="gm-phone gm-phone-' + p.kind + '" role="img" aria-label="' + esc(PHONE[p.kind] + ' từ ' + p.from + ': ' + p.msg) + '">' +
        '<div class="gm-phone-top"><span class="xsmall">' + PHONE[p.kind] + '</span><strong>' + esc(p.from) + '</strong></div>' +
        '<div class="gm-phone-body">' + (p.kind === 'call' ? '<span class="gm-ring" aria-hidden="true"></span>' : '') + '<p class="gm-bubble">' + esc(p.msg) + '</p></div>' +
        (p.kind === 'call' ? '<div class="gm-phone-btns" aria-hidden="true"><span class="is-no"></span><span class="is-yes"></span></div>' : '') + '</div>';
    }
    function calendar(at) {
      if (G.total <= 1) return '';
      if (G.total > 31) return '<span class="bar gm-time" aria-hidden="true"><span style="width:' + Math.round(at / G.total * 100) + '%"></span></span>';
      var h = '<ol class="gm-cal' + (G.total <= 7 ? ' is-big' : '') + (G.countdown ? '' : ' no-goal') + '" aria-hidden="true">';
      for (var d = 1; d <= G.total; d++) h += '<li class="' + (d < at ? 'is-past' : d === at ? 'is-now' : '') + '">' + (G.total <= 7 ? esc(G.unit) + ' ' + d : d) + '</li>';
      return h + '</ol>';
    }
    function focusTitle() { var h = $('.gm-title', root); if (h) h.focus(); }
    function soundBtn() { return '<button type="button" class="gm-sound" data-gm-sound aria-pressed="' + (!S.gameMute) + '">' + (S.gameMute ? 'Âm thanh: tắt' : 'Âm thanh: bật') + '</button>'; }
    function bindSound() {
      var b = $('[data-gm-sound]', root);
      if (b) b.addEventListener('click', function () { S.gameMute = !S.gameMute; save(); b.textContent = S.gameMute ? 'Âm thanh: tắt' : 'Âm thanh: bật'; b.setAttribute('aria-pressed', String(!S.gameMute)); });
    }
    function clearTimer() { if (timerId) { clearInterval(timerId); timerId = null; } }

    // ---- lời thách từ bạn bè: ?thach=<seed>.<vai>.<cấp độ>.<điểm>.<danh hiệu>
    var dare = null;
    (function () {
      var m = /[?&]thach=([0-9a-z]+)\.([a-z0-9-]+)\.([a-z0-9-]+)\.(\d+)\.(\d+)/.exec(location.search);
      if (!m) return;
      var role = G.roles ? G.roles.filter(function (r) { return r.id === m[2]; })[0] : null, lv = lvById(m[3]);
      if ((G.roles && !role) || !lv) return;
      var t = (G.titles || [])[+m[5]];
      dare = { seed: parseInt(m[1], 36), role: role, level: lv, score: +m[4], title: t ? t.title : '' };
    })();

    // ---- màn bắt đầu: lời thách, cấp độ, thử thách tuần, bộ sưu tập, chọn vai
    function renderIntro() {
      clearTimer();
      var wk = weekKey(), wseed = hash(G.slug + wk), wrole = G.roles ? G.roles[wseed % G.roles.length] : null;
      var wbest = REC.week && REC.week.key === wk ? REC.week : null, seen = (REC.seen && REC.seen.t) || {};
      var goals = '<ul class="checks checks-sm">' + G.goals.map(function (g) { return '<li>' + esc(g.label) + '</li>'; }).join('') + '</ul>';
      var levels = LV.length > 1 ? '<div class="gm-levels" role="radiogroup" aria-label="Cấp độ">' + LV.map(function (l) {
        var open = unlocked(l), best = (REC.lvBest || {})[l.id];
        return '<button type="button" role="radio" class="gm-lv' + (open ? '' : ' is-locked') + '" data-lv="' + l.id + '" aria-checked="' + (l.id === pickLv) + '"' + (open ? '' : ' disabled') + '>' +
          '<strong>' + (open ? '' : '🔒 ') + esc(l.name) + '</strong><span class="xsmall">' + esc(open ? l.desc || '' : 'Đạt ' + l.unlock.goals + ' mục tiêu ở mức ' + lvById(l.unlock.level).name + ' để mở') + '</span>' +
          (best != null ? '<span class="xsmall strong">Tốt nhất: ' + best + '/' + G.goals.length + ' mục tiêu</span>' : '') + '</button>';
      }).join('') + '</div>' : '';
      var coll = (G.titles || []).length ? '<details class="gm-coll"><summary><strong>Bộ sưu tập danh hiệu: ' + Object.keys(seen).length + '/' + G.titles.length + '</strong> <span class="small muted">Chọn khác đi để mở khoá</span></summary><ul>' +
        G.titles.map(function (t, i) { return seen[i] ? '<li class="is-open"><strong>' + esc(t.title) + '</strong><span class="xsmall">' + esc(t.desc || '') + '</span></li>' : '<li><strong>???</strong><span class="xsmall">Chưa mở khoá</span></li>'; }).join('') + '</ul></details>' : '';
      var roles = G.roles ? '<div class="gm-roles">' + G.roles.map(function (r, i) {
        var s0 = G.stats[0];
        return '<button type="button" class="gm-role" data-role="' + i + '">' + mascotArt(r.art, 72) +
          '<span class="gm-role-body"><strong>' + esc(r.name) + '</strong><span class="small">' + esc(r.who) + '</span>' +
          '<span class="xsmall muted">' + esc(r.desc) + '</span><span class="xsmall strong">Đầu tháng có ' + fmt(s0, r.start[s0.id]) + '</span></span></button>';
      }).join('') + '</div>' : '<button type="button" class="btn btn-primary" data-gm-free>Chơi ngay</button>';
      root.innerHTML = '<div class="gm-intro"><div class="gm-bar"><p class="sv-count">' + G.total + ' ' + esc(G.unit.toLowerCase()) + ' · mỗi ván một kịch bản, có may có rủi</p>' + soundBtn() + '</div>' +
        (dare ? '<div class="gm-dare">' + mascotArt('khi-determined', 64) + '<div><p class="eyebrow">Bạn bè thách bạn!</p><p><strong>Một người bạn đạt ' + fmtN(dare.score) + ' điểm' +
          (dare.title ? ', danh hiệu “' + esc(dare.title) + '”' : '') + '.</strong> Chơi đúng kịch bản và vận may đó' + (dare.role ? ' với vai ' + esc(dare.role.name) : '') + ', mức ' + esc(dare.level.name) + ', xem ai giỏi hơn.</p>' +
          '<button type="button" class="btn btn-primary btn-sm" data-gm-dare>Nhận lời thách</button></div></div>' : '') +
        '<h2 class="h3 gm-title" tabindex="-1">' + esc(G.title) + '</h2><p>' + esc(G.intro) + '</p>' +
        (G.howto ? '<details class="gm-howto"' + (REC.plays ? '' : ' open') + '><summary><strong>Cách chơi</strong>' + (TIMED ? ' <span class="small muted">· có đồng hồ, nên chơi tập trước</span>' : '') + '</summary><ol>' +
          G.howto.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>' + (G.tip ? '<p class="small"><strong>Mẹo:</strong> ' + esc(G.tip) + '</p>' : '') + '</details>' : '') +
        (REC.score ? '<p class="gm-best">Kỷ lục của bạn: <strong>' + fmtN(REC.score) + ' điểm</strong></p>' : '') +
        '<h3 class="h4">Mục tiêu khi kết thúc</h3>' + goals +
        '<div class="gm-week"><div><p class="eyebrow">Thử thách tuần ' + wk.split('-W')[1] + '</p><p class="small">Cả cộng đồng chơi cùng một kịch bản và cùng vận may' + (wrole ? ', vai <strong>' + esc(wrole.name) + '</strong>' : '') +
          ', mức Thường. So điểm với bạn bè cho công bằng.' + (wbest && wbest.score != null ? ' Điểm tuần này của bạn: <strong>' + fmtN(wbest.score) + '</strong>.' : '') + '</p></div>' +
          '<button type="button" class="btn btn-dark btn-sm" data-gm-week>Chơi thử thách tuần</button></div>' +
        '<div class="gm-lb" data-gm-lb></div>' +
        '<h3 class="h4">Chơi tự do</h3>' + levels +
        (TIMED ? '<label class="gm-check gm-practice"><input type="checkbox" data-gm-practice' + (practice ? ' checked' : '') + '> <span><strong>Chơi tập:</strong> không tính giờ, không có đối thủ tranh lệnh, không tính kỷ lục và bảng xếp hạng.</span></label>' : '') +
        (G.roles ? '<p class="small strong">Chọn nhân vật để bắt đầu:</p>' : '') + roles + coll + '</div>';
      $$('[data-lv]', root).forEach(function (b) {
        b.addEventListener('click', function () { pickLv = b.getAttribute('data-lv'); REC.lv = pickLv; save(); $$('[data-lv]', root).forEach(function (x) { x.setAttribute('aria-checked', String(x === b)); }); });
      });
      var rnd = function () { return (Math.random() * 4294967296) >>> 0; };
      var pc = $('[data-gm-practice]', root); if (pc) pc.addEventListener('change', function () { practice = pc.checked; });
      $$('[data-role]', root).forEach(function (b) { b.addEventListener('click', function () { begin(G.roles[+b.getAttribute('data-role')], rnd(), practice ? 'practice' : 'free', lvById(pickLv)); }); });
      var fb = $('[data-gm-free]', root); if (fb) fb.addEventListener('click', function () { begin(null, rnd(), practice ? 'practice' : 'free', lvById(pickLv)); });
      $('[data-gm-week]', root).addEventListener('click', function () { begin(wrole, wseed, 'week', lvById('thuong') || LV[0]); });
      var db = $('[data-gm-dare]', root); if (db) db.addEventListener('click', function () { begin(dare.role, dare.seed, 'dare', dare.level); });
      lbMini($('[data-gm-lb]', root), G.slug, REC);
      bindSound();
    }
    function begin(role, seed, mode, level) {
      var st = role ? role.start : G.start, v = {};
      Object.keys(st).forEach(function (k) { v[k] = st[k]; });
      Object.keys(level.start || {}).forEach(function (k) { v[k] += level.start[k]; });
      run = { role: role, level: level, v: v, flags: {}, pi: -1, log: [], borrowed: 0, failed: false, seed: seed, mode: mode,
        help: level.help != null ? level.help : 1, helpAt: -1, luck: rngFrom(seed ^ 0x9E3779B9) };
      (role && role.has || []).forEach(function (h) { run.flags[h] = true; });
      run.plan = buildPlan(role, level, rngFrom(seed));
      next();
    }
    function grow() {
      G.stats.forEach(function (s) {
        if (!s.grow_by) return;
        var r = s.round || 1, nv = Math.round(run.v[s.id] * (1 + run.v[s.grow_by] / 100 / (s.periods || 1)) / r) * r;
        run.delta[s.id] = tidy((run.delta[s.id] || 0) + nv - run.v[s.id]);
        run.v[s.id] = nv;
      });
    }
    function snapshot() { var o = {}; Object.keys(run.v).forEach(function (k) { o[k] = run.v[k]; }); return o; }
    function feel(delta) {
      var good = 0, bad = 0;
      Object.keys(delta).forEach(function (k) { var t = tone(STAT[k], delta[k]); if (t === ' is-good') good++; if (t === ' is-bad') bad++; });
      if (bad > good) { beep('bad'); return true; }
      if (good) beep('good');
      return false;
    }
    function next() {
      clearTimer();
      if (run.failed) return renderEnd();
      run.prev = snapshot(); run.delta = {};
      if (run.pi >= 0) grow();   // hết một mốc: chỉ số grow_by (giá phở) tăng theo lạm phát
      run.pi++;
      while (run.pi < run.plan.length && !flagsOk(steps[run.plan[run.pi]])) run.pi++;
      if (run.pi >= run.plan.length) return renderEnd();
      var st = steps[run.plan[run.pi]];
      run.picked = null; run.hit = false; run.outcome = null; run.story = null;
      run.deadline = st.timer && run.mode !== 'practice' ? Date.now() + st.timer * (run.level.timer || 1) * 1000 : 0;
      if (st.auto) { apply(st.auto, run.delta); run.hit = feel(st.auto); }
      if (!st.choices && !st.loan && !st.shop && !st.spin && !st.speed && !st.market && !st.etf && !st.forecast && !st.kelly) { run.log.push({ at: st.at, title: st.title, label: '', fx: run.delta }); run.failed = failed(); }
      if (st.loan) run.loanSel = { apr: G.lender.aprs[1], term: G.lender.terms[0], fee: 0, roll: false, contacts: false };
      if (st.shop) run.cart = {};
      if (st.market) run.mk = mkRound(st);
      if (st.etf) run.et = etfRound(st);
      if (st.forecast) run.fc = fcRound(st);
      if (st.kelly) run.kl = klStart();
      if (st.speed) run.sq = { started: false, over: false, total: run.mode === 'practice' ? 0 : G.speed.seconds * (run.level.timer || 1), log: [], streak: 0, limit: run.mode === 'practice' ? 10 : 0 };
      if (st.spin) { var inc = run.role ? run.role.income : G.income; if (inc) apply({ tien: inc }, run.delta); run.spinning = false; }
      renderStep();
      focusTitle();
    }
    // chọn một phương án: tác động chắc chắn + (nếu có) một kết cục may rủi
    function choose(c) {
      clearTimer();
      run.prev = snapshot();
      var fx = {};
      apply(c.fx, fx);
      (c.outcomes || []).some(function (o) {
        if (run.luck() >= o.p) return false;
        apply(o.fx, fx); if (o.set) run.flags[o.set] = true; run.outcome = o; return true;
      });
      Object.keys(fx).forEach(function (k) { run.delta[k] = tidy((run.delta[k] || 0) + fx[k]); });
      run.lastFx = fx; run.hit = feel(fx);
      if (run.outcome) setTimeout(function () { beep('dice'); }, 250);
      if (c.set) run.flags[c.set] = true;
      var st = steps[run.plan[run.pi]];
      run.log.push({ at: st.at, title: st.title, label: c.label, fx: fx });
      run.failed = failed();
      renderStep();
      var nb = $('[data-gm-next]', root); if (nb) nb.focus();
    }

    // ---- game cho vay (Làm chủ app vay): người chơi đặt điều khoản, khách quyết định, vận may quyết kết cục
    var L = G.lender;
    function loanCalc(sel, c) {
      var cost = sel.apr / 100 * sel.term / 365 + sel.fee / 100, net = c.need * (1 - sel.fee / 100);
      return { cost: cost, net: net, pay: c.need * (1 + sel.apr / 100 * sel.term / 365), eff: Math.round(cost / (1 - sel.fee / 100) * 365 / sel.term * 100) };
    }
    function legalTag(eff) {
      if (eff >= L.crime) return '<span class="gm-legal is-crime">Lãi nặng: có thể bị xử lý hình sự</span>';
      if (eff > L.legal) return '<span class="gm-legal is-over">Vượt trần ' + L.legal + '%/năm</span>';
      return '<span class="gm-legal is-ok">Trong trần ' + L.legal + '%/năm</span>';
    }
    function fill(t, c, x) { return String(t || '').replace(/\{name\}/g, c.name).replace(/\{x\}/g, num(x || 0) + 'đ'); }
    function lend(st, give) {
      var c = st.loan, sel = run.loanSel, r = loanCalc(sel, c), fx = {}, lines = [], who = 'dsoc', note = '', label;
      run.prev = snapshot();
      if (!give) {
        label = 'Từ chối';
        note = c.decline || L.notes.decline;
      } else if (r.eff > c.max_apr) {
        label = 'Đề nghị ' + num(r.eff) + '%/năm';
        lines.push(fill(L.texts.refuse, c));
        note = L.notes.refuse;
      } else {
        label = 'Cho vay ' + num(sel.apr) + '%/năm, ' + sel.term + ' ngày' + (sel.fee ? ', phí hồ sơ ' + sel.fee + '%' : '') + (sel.roll ? ', gia hạn' : '') + (sel.contacts ? ', danh bạ' : '') + ' (thực tế ' + num(r.eff) + '%/năm)';
        var risk = 0;
        if (r.eff >= L.crime) { risk += L.risk.crime_per_apr * r.eff; run.flags['hinh-su'] = true; }
        else if (r.eff > L.legal) risk += L.risk.civil;
        if (r.eff > L.legal) { fx.vuot_tran = 1; run.flags['vuot-tran'] = true; }
        if (sel.fee) run.flags['phi-an'] = true;
        if (sel.contacts) { risk += L.risk.contacts; run.flags['danh-ba'] = true; }
        var p = Math.max(.03, Math.min(.98, c.ability + (L.term_boost[sel.term] || 0) - L.burden * r.cost + (sel.contacts ? L.contacts_boost : 0)));
        var profit = 0, done = false;
        if (sel.fee) lines.push(fill(L.texts.fee, c, c.need * sel.fee / 100));
        if (run.luck() < p) { profit = c.need * r.cost; done = true; lines.push(fill(L.texts.repay, c, r.pay)); }
        for (var i = 0; !done && sel.roll && i < 2; i++) {
          profit += c.need * L.roll_fee / 100; run.flags['gia-han'] = true;
          lines.push(fill(L.texts.roll, c, c.need * L.roll_fee / 100));
          if (run.luck() < p * L.roll_p) { profit += c.need * r.cost; done = true; lines.push(fill(L.texts.repay_late, c, r.pay)); }
        }
        if (!done) {
          var lost = r.net;
          profit += c.need * sel.fee / 100 - lost;
          fx.vo_no = 1;
          if (sel.contacts) { profit += lost * L.recover; risk += L.risk.harass; lines.push(fill(L.texts.harass, c, lost * L.recover)); who = 'khi'; }
          else lines.push(fill(L.texts.default, c, lost));
          if (c.bad) lines.push(c.bad);
          note = sel.contacts ? L.notes.harass : L.notes.default;
        } else {
          if (c.good) lines.push(c.good);
          note = r.eff >= L.crime ? L.notes.crime : r.eff > L.legal ? L.notes.over : L.notes.fair;
        }
        fx.loi_nhuan = Math.round(profit / 1000) * 1000;
        if (risk) fx.rui_ro = Math.round(risk);
      }
      var applied = {};
      apply(fx, applied);
      Object.keys(applied).forEach(function (k) { run.delta[k] = tidy((run.delta[k] || 0) + applied[k]); });
      run.lastFx = applied; run.hit = feel(applied);
      run.story = { lines: lines, note: note, who: who };
      run.picked = give ? 1 : 0;
      run.log.push({ at: st.at, title: c.name + ' · ' + num(c.need) + 'đ', label: label, fx: applied });
      run.failed = failed();
      renderStep();
      var nb = $('[data-gm-next]', root); if (nb) nb.focus();
    }
    function loanBox(st) {
      var c = st.loan, sel = run.loanSel, r = loanCalc(sel, c), done = run.picked !== null;
      var group = function (key, label, opts, unit) {
        return '<fieldset class="gm-field"><legend class="small strong">' + label + '</legend><div class="chips">' + opts.map(function (o) {
          return '<button type="button" class="chip chip-sm" data-ln="' + key + '" data-v="' + o + '" aria-pressed="' + (sel[key] === o) + '"' + (done ? ' disabled' : '') + '>' + num(o) + unit + '</button>';
        }).join('') + '</div></fieldset>';
      };
      var peek = run.helpAt === run.pi;
      return '<div class="gm-loan">' +
        group('apr', 'Lãi suất ghi trên hợp đồng', L.aprs, '%/năm') + group('term', 'Kỳ hạn', L.terms, ' ngày') + group('fee', 'Phí hồ sơ, trừ ngay khi giải ngân', L.fees, '%') +
        '<label class="gm-check"><input type="checkbox" data-ln-b="roll"' + (sel.roll ? ' checked' : '') + (done ? ' disabled' : '') + '> Thu phí gia hạn ' + L.roll_fee + '% mỗi lần nếu khách trễ hạn</label>' +
        '<label class="gm-check"><input type="checkbox" data-ln-b="contacts"' + (sel.contacts ? ' checked' : '') + (done ? ' disabled' : '') + '> Bắt khách cấp quyền đọc danh bạ điện thoại</label>' +
        '<div class="gm-loan-sum"><span>Khách thực nhận <strong>' + num(r.net) + 'đ</strong></span><span>Phải trả <strong>' + num(r.pay) + 'đ</strong> sau ' + sel.term + ' ngày</span>' +
        '<span>Lãi suất thực tế <strong>' + num(r.eff) + '%/năm</strong></span>' + legalTag(r.eff) + '</div>' +
        (peek && !done ? '<p class="gm-peek small">' + mascotArt('dsoc-explain', 28) + 'DSóC soi hồ sơ: khả năng trả nợ <strong>' + (c.ability >= .9 ? 'cao' : c.ability >= .75 ? 'khá' : c.ability >= .55 ? 'trung bình' : 'thấp') + '</strong>' +
          (c.max_apr < 100 ? ', khách có nhiều lựa chọn khác nên rất nhạy với lãi suất.' : ', khách đang cùng đường nên sẽ nhận mọi điều kiện.') + '</p>' : '') +
        (done ? '' : '<div class="btn-row"><button type="button" class="btn btn-primary" data-ln-go="1">Cho vay</button><button type="button" class="btn btn-outline" data-ln-go="0">Từ chối</button></div>') + '</div>';
    }

    // ---- game tính nhẩm tốc độ: câu hỏi sinh theo seed (cùng seed = cùng bộ đề)
    function vnd0(n) { return Number(n).toLocaleString('vi-VN') + 'đ'; }
    function trieu(n) { return Number(n / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 2 }) + ' triệu'; }
    function pc(n) { return Number(n).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + '%'; }
    function pick(R, a) { return a[Math.floor(R() * a.length)]; }
    var QGEN = {
      'tang-giam': function (R) {
        var p0 = pick(R, [10, 12, 20, 25, 40, 50]) * 1000, p = pick(R, [5, 10, 15, 20, 25, 30, 40]), up = R() < .5, p1 = p0 * (1 + (up ? p : -p) / 100);
        return { q: 'Cổ phiếu từ ' + vnd0(p0) + (up ? ' lên ' : ' xuống ') + vnd0(p1) + '. ' + (up ? 'Tăng' : 'Giảm') + ' bao nhiêu %?', a: pc(p),
          d: [pc(Math.round(Math.abs(p1 - p0) / p1 * 1000) / 10), pc(p + 5), pc(p * 2)], why: '(' + vnd0(Math.abs(p1 - p0)) + ' ÷ ' + vnd0(p0) + ') × 100 = ' + pc(p) };
      },
      'giam-gia': function (R) {
        var x = pick(R, [200, 300, 400, 450, 500, 600, 800]) * 1000, p = pick(R, [10, 20, 25, 30, 40, 50]);
        return { q: 'Món hàng ' + vnd0(x) + ' giảm giá ' + p + '%. Còn phải trả bao nhiêu?', a: vnd0(x * (1 - p / 100)),
          d: [vnd0(x * p / 100), vnd0(x - p * 1000), vnd0(x * (1 - p / 100) + 50000)], why: vnd0(x) + ' × ' + (100 - p) + '% = ' + vnd0(x * (1 - p / 100)) };
      },
      'lai-don': function (R) {
        var P = pick(R, [20, 50, 100, 200]) * 1e6, r = pick(R, [5, 6, 7, 8, 10]);
        return { q: 'Gửi tiết kiệm ' + trieu(P) + ', lãi ' + r + '%/năm. Sau 1 năm được bao nhiêu tiền lãi?', a: trieu(P * r / 100),
          d: [trieu(P * (1 + r / 100)), trieu(P * r / 10), trieu(P * r / 50)], why: trieu(P) + ' × ' + r + '% = ' + trieu(P * r / 100) };
      },
      'ty-gia': function (R) {
        var k = pick(R, [24000, 25000, 26000]), u = pick(R, [100, 200, 400, 500, 1000]);
        return { q: 'Tỷ giá 1 USD = ' + vnd0(k) + '. Đổi ' + u + ' USD được bao nhiêu tiền?', a: trieu(u * k),
          d: [trieu(u * k * 10), trieu(u * k / 10), trieu(u * (k + 1000))], why: u + ' × ' + vnd0(k) + ' = ' + trieu(u * k) };
      },
      'lo-co-phieu': function (R) {
        var n = pick(R, [100, 200, 300, 500, 1000]), x = pick(R, [12500, 18000, 25500, 32000, 45500]);
        return { q: 'Mua ' + n + ' cổ phiếu giá ' + vnd0(x) + ' (chưa tính phí). Hết bao nhiêu tiền?', a: vnd0(n * x),
          d: [vnd0(n * x * 10), vnd0(n * x / 10), vnd0((n + 100) * x)], why: n + ' × ' + vnd0(x) + ' = ' + vnd0(n * x) };
      },
      'lai-thuc': function (R) {
        var r = pick(R, [5, 6, 7, 8]), i = pick(R, [2, 3, 4, 5, 6]);
        return { q: 'Lãi tiết kiệm ' + r + '%/năm, lạm phát ' + i + '%/năm. Lãi thực khoảng bao nhiêu?', a: pc(r - i),
          d: [pc(r + i), pc(r), pc(i)], why: 'Lãi thực ≈ lãi danh nghĩa − lạm phát = ' + r + '% − ' + i + '% = ' + pc(r - i) };
      },
      'quy-tac-72': function (R) {
        var r = pick(R, [4, 6, 8, 9, 12]);
        return { q: 'Lãi ' + r + '%/năm, lãi nhập gốc. Khoảng bao nhiêu năm thì tiền tăng gấp đôi?', a: (72 / r) + ' năm',
          d: [Math.round(100 / r) + ' năm', (72 / r * 2) + ' năm', (72 / r + 3) + ' năm'], why: 'Quy tắc 72: 72 ÷ ' + r + ' = ' + (72 / r) + ' năm' };
      },
      'pe': function (R) {
        var e = pick(R, [1000, 2000, 2500, 4000, 5000]), m = pick(R, [8, 10, 12, 15, 20]);
        return { q: 'Giá cổ phiếu ' + vnd0(e * m) + ', lợi nhuận mỗi cổ phiếu (EPS) ' + vnd0(e) + '. P/E bằng bao nhiêu?', a: String(m),
          d: [String(m + 2), String(m - 2), pc(Math.round(100 / m * 10) / 10)], why: vnd0(e * m) + ' ÷ ' + vnd0(e) + ' = ' + m };
      },
      'gia-tran': function (R) {
        var ref = pick(R, [20, 30, 40, 50]) * 1000, up = R() < .5, v = ref * (up ? 1.07 : 0.93);
        return { q: 'Giá tham chiếu trên HOSE là ' + vnd0(ref) + '. Giá ' + (up ? 'trần' : 'sàn') + ' hôm nay là bao nhiêu?', a: vnd0(v),
          d: [vnd0(ref * (up ? 1.1 : 0.9)), vnd0(ref * (up ? 1.15 : 0.85)), vnd0(ref * (up ? 0.93 : 1.07))], why: 'Biên độ HOSE ±7%: ' + vnd0(ref) + ' × ' + (up ? '107%' : '93%') + ' = ' + vnd0(v) };
      },
      'co-tuc': function (R) {
        var c = [[1000, 20000], [1500, 30000], [2000, 40000], [2000, 25000], [3000, 50000], [1200, 30000]][Math.floor(R() * 6)], y = c[0] / c[1] * 100;
        return { q: 'Cổ tức tiền mặt ' + vnd0(c[0]) + '/cổ phiếu, giá cổ phiếu ' + vnd0(c[1]) + '. Tỷ suất cổ tức?', a: pc(y),
          d: [pc(y * 2), pc(y / 2), pc(y + 3)], why: vnd0(c[0]) + ' ÷ ' + vnd0(c[1]) + ' = ' + pc(y) };
      },
      'lai-kep': function (R) {
        var r = pick(R, [10, 20]), P = 100e6, v = P * Math.pow(1 + r / 100, 2);
        return { q: 'Gửi 100 triệu, lãi ' + r + '%/năm, lãi nhập gốc. Sau 2 năm có bao nhiêu?', a: trieu(v),
          d: [trieu(P * (1 + 2 * r / 100)), trieu(P * (1 + r / 100)), trieu(v + 10e6)], why: '100 × ' + (1 + r / 100).toLocaleString('vi-VN') + ' × ' + (1 + r / 100).toLocaleString('vi-VN') + ' = ' + trieu(v) };
      },
      'hoi-von': function (R) {
        var l = pick(R, [20, 25, 50, 75]), g = Math.round(l / (100 - l) * 1000) / 10;
        return { q: 'Cổ phiếu giảm ' + l + '%. Phải tăng bao nhiêu % mới về lại giá cũ?', a: pc(g),
          d: [pc(l), pc(l * 2 === g ? l * 3 : l * 2), pc(g + 10)], why: l + ' ÷ (100 − ' + l + ') = ' + pc(g) };
      }
    };
    function makeQ() {
      var gens = run.level.gens || Object.keys(QGEN), R = run.luck, g = QGEN[pick(R, gens)](R), seen = {}, opts = [];
      [g.a].concat(g.d).forEach(function (o) { if (!seen[o]) { seen[o] = 1; opts.push(o); } });
      for (var k = 1; opts.length < 4 && k < 20; k++) {
        var x = g.a.replace(/-?[\d.,]+/, function (n) { var v = parseFloat(n.replace(/\./g, '').replace(',', '.')); return (v ? Math.round(v * (1 + .1 * k) * 10) / 10 : k).toLocaleString('vi-VN'); });
        if (!seen[x]) { seen[x] = 1; opts.push(x); }
      }
      opts = opts.slice(0, 4);
      for (var i = opts.length - 1; i > 0; i--) { var j = Math.floor(R() * (i + 1)), t = opts[i]; opts[i] = opts[j]; opts[j] = t; }
      return { q: g.q, a: g.a, opts: opts, why: g.why };
    }
    function speedBox(st) {
      var sq = run.sq;
      if (!sq.started) return '<div class="gm-speed is-ready"><p>' + esc(st.text) + '</p><p class="small strong">' + (sq.limit ? 'Chơi tập: ' + sq.limit + ' câu, không tính giờ.' : 'Thời gian: ' + Math.round(sq.total) + ' giây · ' + (run.level.penalty ? 'Sai bị trừ ' + run.level.penalty + ' giây' : 'Sai không bị trừ giờ')) + '</p>' +
        '<button type="button" class="btn btn-primary gm-spin" data-sp-start>Bắt đầu</button></div>';
      if (sq.over) return '<div class="gm-speed"><p class="gm-timeout strong">' + (sq.limit ? 'Xong ' + sq.limit + ' câu tập!' : '⏰ Hết giờ!') + ' Bạn trả lời ' + sq.log.length + ' câu, đúng ' + run.v.dung + ' câu.</p>' +
        '<details class="gm-recap" open><summary>Xem đáp án</summary><ol>' + sq.log.map(function (x) {
          return '<li><span class="' + (x.ok ? 'gm-ok' : 'gm-no') + '">' + (x.ok ? '✓' : '✗') + '</span> ' + esc(x.q) + ' <strong>' + esc(x.a) + '</strong>' + (x.ok ? '' : ' <span class="xsmall muted">(bạn chọn ' + esc(x.pick) + ')</span>') + '<br><span class="xsmall muted">' + esc(x.why) + '</span></li>';
        }).join('') + '</ol></details></div>';
      var c = sq.cur, last = sq.log[sq.log.length - 1];
      return '<div class="gm-speed">' + (sq.limit ? '' : '<div class="gm-timer" role="timer" aria-live="off"><span class="bar"><span data-gm-tbar></span></span><span class="small strong" data-gm-tleft></span></div>') +
        '<p class="sv-count">Câu ' + (sq.log.length + 1) + (sq.limit ? '/' + sq.limit : '') + ' · Đúng ' + run.v.dung + ' · Chuỗi ' + sq.streak + (sq.streak >= 3 ? ' 🔥' : '') + '</p>' +
        '<p class="gm-q" aria-live="polite">' + esc(c.q) + '</p><div class="gm-qopts">' + c.opts.map(function (o, k) {
          return '<button type="button" class="gm-opt gm-qopt" data-q="' + k + '"><span class="gm-key">' + (k + 1) + '</span>' + esc(o) + '</button>';
        }).join('') + '</div>' +
        (last ? '<p class="gm-flash ' + (last.ok ? 'is-ok' : 'is-no') + '">' + (last.ok ? '✓ Đúng' : '✗ Đáp án: ' + esc(last.a)) + '</p>' : '<p class="gm-flash"></p>') + '</div>';
    }
    function answer(k) {
      var sq = run.sq, c = sq.cur, ok = c.opts[k] === c.a;
      if (!sq.started || sq.over) return;
      sq.log.push({ q: c.q, a: c.a, pick: c.opts[k], ok: ok, why: c.why });
      if (ok) { run.v.dung++; sq.streak++; run.v.chuoi = Math.max(run.v.chuoi, sq.streak); beep('good'); }
      else { run.v.sai++; sq.streak = 0; beep('bad'); if (run.level.penalty) sq.deadline -= run.level.penalty * 1000; }
      sq.cur = makeQ();
      if (sq.limit && sq.log.length >= sq.limit) return speedEnd();
      renderStep();
    }
    function speedEnd() {
      var sq = run.sq; if (sq.over) return;
      sq.over = true; clearTimer();
      var st = steps[run.plan[run.pi]];
      run.log.push({ at: st.at, title: st.title, label: 'Đúng ' + run.v.dung + '/' + sq.log.length + ' câu, chuỗi dài nhất ' + run.v.chuoi, fx: {} });
      run.picked = 1;
      renderStep();
      var nb = $('[data-gm-next]', root); if (nb) nb.focus();
    }
    document.addEventListener('keydown', function (e) {
      if (!run || !run.sq || !run.sq.started || run.sq.over || e.altKey || e.ctrlKey || e.metaKey) return;
      var k = '1234'.indexOf(e.key); if (k >= 0) { e.preventDefault(); answer(k); }
    });

    // ---- game giao dịch (Giá mua – Giá bán): 3 thẻ số, khớp lệnh theo báo giá hoặc tự tạo lập thị trường
    // Giá tính bằng nghìn đồng; mỗi lô 100 cổ phiếu → lãi/lỗ (đồng) = chênh lệch × số lô × 100.000
    var MK = G.market || {}, LOT = 100000;
    var MK_EVENTS = {
      'chan': { label: 'Vòng này chỉ có thẻ chẵn (2, 4, 6, 8, 10)', deck: [2, 4, 6, 8, 10] },
      'lon': { label: 'Vòng này chỉ có thẻ từ 6 trở lên', deck: [6, 7, 8, 9, 10] },
      'nho': { label: 'Vòng này chỉ có thẻ từ 1 đến 5', deck: [1, 2, 3, 4, 5] },
      'mot-11': { label: 'Thẻ 1 vòng này được tính là 11 điểm', deck: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], map: { 1: 11 } }
    };
    function mkRound(st) {
      var R = run.luck, m = st.market, ev = null;
      if (m.event === 'random' && R() < (run.level.events != null ? run.level.events : .5)) { var ks = Object.keys(MK_EVENTS); ev = ks[Math.floor(R() * ks.length)]; }
      else if (m.event && MK_EVENTS[m.event]) ev = m.event;
      var deck = (ev ? MK_EVENTS[ev].deck : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).slice(), val = function (c) { return ev && MK_EVENTS[ev].map && MK_EVENTS[ev].map[c] || c; };
      var cards = [];
      for (var i = 0; i < 3; i++) cards.push(deck.splice(Math.floor(R() * deck.length), 1)[0]);
      var shown = m.shown, known = cards.slice(0, shown).reduce(function (s, c) { return s + val(c); }, 0);
      var rest = deck.concat(cards.slice(shown)), avg = rest.reduce(function (s, c) { return s + val(c); }, 0) / rest.length;
      var evx = Math.round((known + (3 - shown) * avg) * 10) / 10, truth = cards.reduce(function (s, c) { return s + val(c); }, 0);
      var r = { cards: cards, val: val, shown: shown, ev: evx, avg: Math.round(avg * 100) / 100, known: known, truth: truth, event: ev, phase: m.phase, units: 5 };
      if (m.phase === 'take') {
        var noise = [-4, -3, -2, -1, 0, 0, 1, 2, 3, 4][Math.floor(R() * 10)], sp = 1 + Math.floor(R() * 2), mid = Math.round(evx) + noise;
        r.bid = mid - 1; r.ask = r.bid + sp + 1;   // chênh lệch 2–3
        r.vb = 10 * (1 + Math.floor(R() * 9)); r.va = 10 * (1 + Math.floor(R() * 9));
      } else {
        var c0 = Math.round(evx);
        r.qb = c0 - 1; r.qa = c0 + 1;
        r.traders = [];
        // khách biết tin không biết hết: họ nhìn trộm được thêm 1 thẻ úp (nếu còn), nên ước lượng tốt hơn bạn một chút
        if (shown < 3) {
          var peekC = cards[shown], rest2 = rest.filter(function (c) { return c !== peekC; }), avg2 = rest2.reduce(function (s, c) { return s + val(c); }, 0) / rest2.length;
          r.inf = known + val(peekC) + (2 - shown) * avg2;
        } else r.inf = truth;
        for (var k = 0; k < (MK.traders || 5); k++) r.traders.push({ informed: R() < (run.level.informed != null ? run.level.informed : .35), side: R() < .5 ? 'buy' : 'sell', size: 1 + Math.floor(R() * 3), isize: 2 + Math.floor(R() * 2) });
      }
      return r;
    }
    function cardHtml(r, open) {
      return '<div class="mk-cards">' + r.cards.map(function (c, i) {
        var up = open || i < r.shown;
        return '<span class="mk-card' + (up ? ' is-up' : '') + (open && i >= r.shown ? ' is-flip' : '') + '"' + (up ? '' : ' aria-label="Thẻ úp"') + '>' + (up ? r.val(c) : '?') + '</span>';
      }).join('') + '</div>';
    }
    function evHint(r) {
      return 'Giá trị kỳ vọng ≈ ' + (r.shown ? 'thẻ đã lật ' + r.known + ' + ' : '') + (3 - r.shown) + ' thẻ úp × trung bình các thẻ còn lại ' + num(r.avg, 2) + ' = ' + num(r.ev, 1) + ' (nghìn đồng).';
    }
    function marketBox(st) {
      var r = run.mk, done = run.picked !== null, peek = run.helpAt === run.pi, lim = (run.level.spread_max || MK.spread_max || 3);
      var h = (r.event ? '<p class="gm-shock"><span class="xsmall strong">Luật bất ngờ:</span> ' + esc(MK_EVENTS[r.event].label) + '</p>' : '') +
        '<div class="mk-table"><div><p class="xsmall strong">CỔ PHIẾU HẠT DẺ · giá trị thật = tổng 3 thẻ (nghìn đồng)</p>' + cardHtml(r, done) + '</div>';
      if (st.market.phase === 'take') {
        h += '<table class="mk-board"><thead><tr><th>KL mua</th><th>Giá mua</th><th>Giá bán</th><th>KL bán</th></tr></thead><tbody><tr><td>' + r.vb + '</td><td class="is-bid">' + r.bid + '</td><td class="is-ask">' + r.ask + '</td><td>' + r.va + '</td></tr></tbody></table></div>';
        if (!done) h += '<div class="mk-ctl"><fieldset class="gm-field"><legend class="small strong">Số lô (1 lô = 100 cổ phiếu)</legend><div class="chips">' + [1, 2, 5, 10].map(function (u) {
            return '<button type="button" class="chip chip-sm" data-mk-u="' + u + '" aria-pressed="' + (r.units === u) + '">' + u + ' lô</button>'; }).join('') + '</div></fieldset>' +
          '<div class="btn-row"><button type="button" class="btn btn-primary mk-buy" data-mk="buy">Mua ' + r.units + ' lô ở giá bán ' + r.ask + '</button>' +
          '<button type="button" class="btn btn-dark mk-sell" data-mk="sell">Bán ' + r.units + ' lô ở giá mua ' + r.bid + '</button>' +
          '<button type="button" class="btn btn-outline" data-mk="skip">Bỏ qua</button></div></div>';
      } else {
        var sp = r.qa - r.qb, ok = sp >= 1 && sp <= lim;
        h += '<div class="mk-quote"><div class="mk-step"><span class="small strong">Giá mua của bạn</span><div><button type="button" class="chip chip-sm" data-mk-q="qb:-1"' + (done ? ' disabled' : '') + ' aria-label="Giảm giá mua">−</button><strong class="mk-num is-bid">' + r.qb + '</strong><button type="button" class="chip chip-sm" data-mk-q="qb:1"' + (done ? ' disabled' : '') + ' aria-label="Tăng giá mua">+</button></div></div>' +
          '<div class="mk-step"><span class="small strong">Giá bán của bạn</span><div><button type="button" class="chip chip-sm" data-mk-q="qa:-1"' + (done ? ' disabled' : '') + ' aria-label="Giảm giá bán">−</button><strong class="mk-num is-ask">' + r.qa + '</strong><button type="button" class="chip chip-sm" data-mk-q="qa:1"' + (done ? ' disabled' : '') + ' aria-label="Tăng giá bán">+</button></div></div>' +
          '<p class="small">Chênh lệch giá mua – bán: <strong>' + sp + '</strong> (cho phép 1 đến ' + lim + ')' + (ok ? '' : ' <span class="gm-warn">Chưa hợp lệ</span>') + '</p></div></div>';
        if (!done) h += '<div class="btn-row"><button type="button" class="btn btn-primary" data-mk="quote"' + (ok ? '' : ' disabled') + '>Gửi báo giá</button><span class="small muted">' + (MK.traders || 5) + ' khách sẽ lần lượt tới. Có người chỉ giao dịch khi giá bạn lệch.</span></div>';
      }
      if (peek && !done) h += '<p class="gm-peek small">' + mascotArt('dsoc-explain', 28) + esc(evHint(r)) + '</p>';
      if (!done && run.deadline) h = '<div class="gm-timer" role="timer" aria-live="off"><span class="bar"><span data-gm-tbar></span></span><span class="small strong" data-gm-tleft></span></div>' + h;
      return h;
    }
    function mkSettle(st, act) {
      var r = run.mk, V = r.truth, lines = [], pnl = 0, who = 'dsoc', note = '', label;
      clearTimer(); run.prev = snapshot();
      if (st.market.phase === 'take') {
        if (act === 'buy') { pnl = (V - r.ask) * r.units; label = 'Mua ' + r.units + ' lô giá ' + r.ask; }
        else if (act === 'sell') { pnl = (r.bid - V) * r.units; label = 'Bán ' + r.units + ' lô giá ' + r.bid; }
        else { label = act === 'timeout' ? 'Hết giờ, bỏ qua' : 'Bỏ qua'; run.flags['bo-qua'] = (run.flags['bo-qua'] || 0) + 1; }
        lines.push('Lật thẻ: giá trị thật = ' + V + ' nghìn đồng (kỳ vọng trước khi lật: ' + num(r.ev, 1) + ').');
        var edge = act === 'buy' ? r.ev - r.ask : act === 'sell' ? r.bid - r.ev : Math.max(r.ev - r.ask, r.bid - r.ev);
        if (act === 'buy' || act === 'sell') {
          lines.push((pnl >= 0 ? 'Lãi ' : 'Lỗ ') + num(Math.abs(pnl * LOT)) + 'đ.');
          note = edge > 0 ? (pnl >= 0 ? MK.notes.edge_win : MK.notes.edge_lose) : MK.notes.no_edge;
          who = edge > 0 ? 'dsoc' : 'khi';
          if (r.units === 10) run.flags['tat-tay'] = (run.flags['tat-tay'] || 0) + 1;
        } else note = edge > 0.5 ? MK.notes.missed : MK.notes.skip_ok;
      } else {
        if (act === 'timeout') { label = 'Hết giờ, không báo giá'; lines.push('Bạn không kịp báo giá, khách bỏ đi hết.'); note = MK.notes.skip_ok; }
        else {
          label = 'Báo giá ' + r.qb + ' – ' + r.qa;
          var sp = r.qa - r.qb, hits = 0, pos = 0;
          r.traders.forEach(function (t, i) {
            var n = 'Khách ' + (i + 1) + (t.informed ? ' (biết tin)' : ' (nhà đầu tư lẻ)');
            if (t.informed) {
              if (r.inf > r.qa + .5) { pnl += (r.qa - V) * t.isize; pos -= t.isize; hits++; lines.push(n + ' mua ' + t.isize + ' lô của bạn ở giá ' + r.qa + '.'); }
              else if (r.inf < r.qb - .5) { pnl += (V - r.qb) * t.isize; pos += t.isize; hits++; lines.push(n + ' bán ' + t.isize + ' lô cho bạn ở giá ' + r.qb + '.'); }
              else lines.push(n + ' thấy giá hợp lý, không giao dịch.');
            } else if (sp > (MK.noise_max || 3)) lines.push(n + ' chê chênh lệch giá quá rộng, bỏ đi.');
            else if (t.side === 'buy') { pnl += (r.qa - V) * t.size; pos -= t.size; lines.push(n + ' mua ' + t.size + ' lô ở giá ' + r.qa + '.'); }
            else { pnl += (V - r.qb) * t.size; pos += t.size; lines.push(n + ' bán ' + t.size + ' lô ở giá ' + r.qb + '.'); }
          });
          lines.push('Lật thẻ: giá trị thật = ' + V + '. ' + (pnl >= 0 ? 'Lãi ' : 'Lỗ ') + num(Math.abs(pnl * LOT)) + 'đ.');
          if (hits) { run.flags['bi-bat-bai'] = (run.flags['bi-bat-bai'] || 0) + hits; who = 'khi'; note = MK.notes.picked_off; }
          else note = sp > (MK.noise_max || 3) ? MK.notes.too_wide : MK.notes.good_quote;
          run.mkDev = run.mkDev || [];
          run.mkDev.push(Math.abs((r.qa + r.qb) / 2 - r.ev));
        }
      }
      var fx = { lai_lo: pnl * LOT }, cur = -Math.min(0, pnl * LOT);
      if (cur > run.v.lo_max) fx.lo_max = cur - run.v.lo_max;
      var dev = run.mkDev && run.mkDev.length ? Math.round(run.mkDev.reduce(function (a, b) { return a + b; }, 0) / run.mkDev.length * 10) / 10 : 0;
      if (dev !== run.v.lech) fx.lech = tidy(dev - run.v.lech);
      var applied = {}; apply(fx, applied);
      Object.keys(applied).forEach(function (k) { run.delta[k] = tidy((run.delta[k] || 0) + applied[k]); });
      run.lastFx = applied; run.hit = feel(applied);
      run.story = { lines: lines, note: note, who: who };
      run.picked = 1;
      run.log.push({ at: st.at, title: st.title, label: label, fx: applied });
      renderStep();
      var nb = $('[data-gm-next]', root); if (nb) nb.focus();
    }

    // ---- game Chênh lệch giá ETF: tính NAV của rổ, so với giá mua/bán ETF, nhanh tay trước các nhà giao dịch khác
    var EF = G.etf || {};
    function n2(v, d) { return Number(v).toLocaleString('vi-VN', { minimumFractionDigits: d == null ? 2 : d, maximumFractionDigits: d == null ? 2 : d }); }
    function etfRound(st) {
      var R = run.luck, n = run.level.stocks || EF.basket.length, step = run.level.tick || 0.1;
      var basket = EF.basket.slice(0, n), wsum = basket.reduce(function (s, b) { return s + b.w; }, 0);
      var rows = basket.map(function (b) {
        var p = Math.round(b.price * (1 + (R() * 6 - 3) / 100) / step) * step;
        return { t: b.ticker, w: Math.round(b.w / wsum * 100) / 100, p: Math.round(p * 100) / 100 };
      });
      var nav = Math.round(rows.reduce(function (s, x) { return s + x.w * x.p; }, 0) * 100) / 100;
      var mis = EF.mispricing[Math.floor(R() * EF.mispricing.length)], mid = nav * (1 + mis / 100), half = nav * EF.spread_pct / 200;
      var ai = (EF.ai_time[0] + R() * (EF.ai_time[1] - EF.ai_time[0])) * (run.level.ai || 1);
      return { rows: rows, nav: nav, mis: mis, bid: Math.round((mid - half) * 100) / 100, ask: Math.round((mid + half) * 100) / 100, ai: ai, units: 10, t0: Date.now() };
    }
    function etfBox(st) {
      var r = run.et, done = run.picked !== null, peek = run.helpAt === run.pi;
      var h = (!done && run.deadline ? '<div class="gm-timer" role="timer" aria-live="off"><span class="bar"><span data-gm-tbar></span></span><span class="small strong" data-gm-tleft></span></div>' : '') +
        '<div class="mk-table"><table class="mk-board etf-basket"><thead><tr><th>Mã</th><th>Tỷ trọng</th><th>Giá</th></tr></thead><tbody>' + r.rows.map(function (x) {
          return '<tr><td>' + esc(x.t) + '</td><td>' + n2(x.w * 100, 0) + '%</td><td>' + n2(x.p) + '</td></tr>';
        }).join('') + '</tbody></table>' +
        '<table class="mk-board"><thead><tr><th colspan="2">' + esc(EF.name) + ' (nghìn đồng)</th></tr><tr><th>Giá mua</th><th>Giá bán</th></tr></thead><tbody><tr><td class="is-bid">' + n2(r.bid) + '</td><td class="is-ask">' + n2(r.ask) + '</td></tr></tbody></table></div>';
      if (done) h += '<p class="small">NAV thật = <strong>' + n2(r.nav) + '</strong> nghìn đồng/chứng chỉ quỹ.</p>';
      else h += '<div class="mk-ctl"><fieldset class="gm-field"><legend class="small strong">Số lô (1 lô = 100 chứng chỉ quỹ)</legend><div class="chips">' + [1, 5, 10, 20].map(function (u) {
          return '<button type="button" class="chip chip-sm" data-et-u="' + u + '" aria-pressed="' + (r.units === u) + '">' + u + ' lô</button>'; }).join('') + '</div></fieldset>' +
        '<div class="btn-row"><button type="button" class="btn mk-buy" data-et="buy">Mua ETF ở giá ' + n2(r.ask) + '</button><button type="button" class="btn mk-sell" data-et="sell">Bán ETF ở giá ' + n2(r.bid) + '</button><button type="button" class="btn btn-outline" data-et="skip">Bỏ qua</button></div>' +
        '<p class="xsmall muted">Phí hai chiều (ETF và rổ cổ phiếu) ' + n2(EF.fee_pct, 1) + '% giá trị giao dịch. ' + (run.mode === 'practice' ? 'Chơi tập: không có đối thủ tranh lệnh, cứ thong thả tính.' : 'Các nhà giao dịch khác cũng đang tính, chậm tay là mất cơ hội.') + '</p></div>';
      if (peek && !done) h += '<p class="gm-peek small">' + mascotArt('dsoc-explain', 28) + 'NAV = ' + r.rows.map(function (x) { return n2(x.w, 2) + ' × ' + n2(x.p); }).join(' + ') + ' ≈ <strong>' + n2(r.nav) + '</strong>. Mua nếu NAV cao hơn giá bán đủ để bù phí, bán nếu NAV thấp hơn giá mua.</p>';
      return h;
    }
    function etfSettle(st, act) {
      var r = run.et, secs = (Date.now() - r.t0) / 1000, lines = [], note, who = 'dsoc', label, fx = {};
      clearTimer(); run.prev = snapshot();
      var lotv = 100 * 1000, edgeBuy = r.nav - r.ask, edgeSell = r.bid - r.nav, fee = EF.fee_pct / 100;
      var best = Math.max(edgeBuy, edgeSell) - fee * r.nav;   // lợi thế thật sau phí (nghìn đồng/ccq)
      if (act === 'buy' || act === 'sell') {
        var edge = act === 'buy' ? edgeBuy : edgeSell, px = act === 'buy' ? r.ask : r.bid, gone = edge > 0 && run.mode !== 'practice' && secs > r.ai, pnl;
        label = (act === 'buy' ? 'Mua ' : 'Bán ') + r.units + ' lô giá ' + n2(px) + ' sau ' + n2(secs, 0) + ' giây';
        if (gone) {
          pnl = (-r.nav * EF.spread_pct / 200 - fee * r.nav) * r.units * lotv;
          lines.push('Chậm hơn các nhà giao dịch khác (' + n2(r.ai, 0) + ' giây): giá ETF đã về sát NAV khi lệnh của bạn tới.');
          note = EF.notes.slow; who = 'khi';
        } else {
          pnl = (edge - fee * px) * r.units * lotv;
          if (edge < 0) { fx.sai_chieu = 1; note = EF.notes.wrong; who = 'khi'; }
          else if (edge - fee * px <= 0) note = EF.notes.fee;
          else { fx.co_hoi = 1; note = EF.notes.win; }
        }
        lines.push('NAV thật ' + n2(r.nav) + ' · ETF ' + (r.mis > 0 ? 'cao hơn' : r.mis < 0 ? 'thấp hơn' : 'bằng') + ' NAV ' + n2(Math.abs(r.mis), 1) + '% · ' + (pnl >= 0 ? 'Lãi ' : 'Lỗ ') + num(Math.abs(Math.round(pnl / 1000) * 1000)) + 'đ sau phí.');
        fx.lai_lo = Math.round(pnl / 1000) * 1000;
      } else {
        label = act === 'timeout' ? 'Hết giờ, bỏ qua' : 'Bỏ qua';
        lines.push('NAV thật ' + n2(r.nav) + ' · ETF lệch NAV ' + n2(r.mis, 1) + '%.');
        note = best > 0 ? EF.notes.missed : EF.notes.skip_ok;
      }
      var applied = {}; apply(fx, applied);
      Object.keys(applied).forEach(function (k) { run.delta[k] = tidy((run.delta[k] || 0) + applied[k]); });
      run.lastFx = applied; run.hit = feel(applied);
      run.story = { lines: lines, note: note, who: who }; run.picked = 1;
      run.log.push({ at: st.at, title: st.title, label: label, fx: applied });
      renderStep(); var nb = $('[data-gm-next]', root); if (nb) nb.focus();
    }

    // ---- game Dự báo xác suất (kiểu hợp đồng sự kiện): cập nhật Bayes, báo giá hai chiều theo %
    var FC = G.forecast || {};
    function fcRound(st) {
      var R = run.luck, f = st.forecast, odds = f.base / (100 - f.base) * (f.lr || 1), post = odds / (1 + odds) * 100, band = run.level.band != null ? run.level.band : FC.band;
      var truth = Math.max(1, Math.min(99, post + (R() * 2 - 1) * band)), c0 = Math.round(post);
      var tr = [];
      for (var k = 0; k < (FC.traders || 5); k++) tr.push({ informed: R() < (run.level.informed != null ? run.level.informed : .35), side: R() < .5 ? 'buy' : 'sell', size: 1 + Math.floor(R() * 2), isize: 2 + Math.floor(R() * 2) });
      return { post: Math.round(post * 10) / 10, truth: Math.round(truth * 10) / 10, qb: Math.max(0, c0 - 3), qa: Math.min(100, c0 + 3), traders: tr };
    }
    function fcBox(st) {
      var r = run.fc, f = st.forecast, done = run.picked !== null, peek = run.helpAt === run.pi, lim = run.level.width_max || FC.width_max, w = r.qa - r.qb, ok = w >= 1 && w <= lim;
      var h = (!done && run.deadline ? '<div class="gm-timer" role="timer" aria-live="off"><span class="bar"><span data-gm-tbar></span></span><span class="small strong" data-gm-tleft></span></div>' : '') +
        '<div class="fc-brief"><p><span class="xsmall strong">TỶ LỆ NỀN</span> ' + esc(f.base_text) + ' <strong>' + n2(f.base, 0) + '%</strong></p>' +
        (f.evidence ? '<p><span class="xsmall strong">BẰNG CHỨNG</span> ' + esc(f.evidence) + ' <strong>(làm khả năng ' + (f.lr >= 1 ? 'tăng ' + n2(f.lr, 1) + ' lần' : 'giảm ' + n2(1 / f.lr, 1) + ' lần') + ' theo tỷ lệ cược)</strong></p>' : '<p><span class="xsmall strong">BẰNG CHỨNG</span> Không có thông tin gì thêm.</p>') +
        '<p class="xsmall muted">Hợp đồng trả 100 điểm nếu sự kiện xảy ra, 0 điểm nếu không. 1 điểm = 1.000đ, mỗi lô 10 hợp đồng.</p></div>' +
        '<div class="mk-quote"><div class="mk-step"><span class="small strong">Giá mua (%)</span><div><button type="button" class="chip chip-sm" data-fc-q="qb:-1"' + (done ? ' disabled' : '') + ' aria-label="Giảm giá mua">−</button><strong class="mk-num is-bid">' + r.qb + '</strong><button type="button" class="chip chip-sm" data-fc-q="qb:1"' + (done ? ' disabled' : '') + ' aria-label="Tăng giá mua">+</button></div></div>' +
        '<div class="mk-step"><span class="small strong">Giá bán (%)</span><div><button type="button" class="chip chip-sm" data-fc-q="qa:-1"' + (done ? ' disabled' : '') + ' aria-label="Giảm giá bán">−</button><strong class="mk-num is-ask">' + r.qa + '</strong><button type="button" class="chip chip-sm" data-fc-q="qa:1"' + (done ? ' disabled' : '') + ' aria-label="Tăng giá bán">+</button></div></div>' +
        '<p class="small">Độ rộng: <strong>' + w + '</strong> (cho phép 1 đến ' + lim + ')' + (ok ? '' : ' <span class="gm-warn">Chưa hợp lệ</span>') + ' · Xác suất bạn đang báo: <strong>' + n2((r.qa + r.qb) / 2, 1) + '%</strong></p></div>';
      if (peek && !done) h += '<p class="gm-peek small">' + mascotArt('dsoc-explain', 28) + 'Đổi sang tỷ lệ cược: ' + n2(f.base, 0) + ' : ' + n2(100 - f.base, 0) + (f.lr && f.lr !== 1 ? ', nhân ' + n2(f.lr, 1) : '') + ' → xác suất ≈ <strong>' + n2(r.post, 1) + '%</strong>.</p>';
      if (!done) h += '<div class="btn-row"><button type="button" class="btn btn-primary" data-fc="quote"' + (ok ? '' : ' disabled') + '>Gửi báo giá</button></div>';
      return h;
    }
    function fcSettle(st, act) {
      var r = run.fc, P = r.truth, lines = [], pnl = 0, hits = 0, who = 'dsoc', note, label, unit = 10 * 1000, fx = {};
      clearTimer(); run.prev = snapshot();
      if (act === 'timeout') { label = 'Hết giờ, không báo giá'; lines.push('Bạn không kịp báo giá.'); note = FC.notes.timeout; }
      else {
        var w = r.qa - r.qb, mid = (r.qa + r.qb) / 2;
        label = 'Báo giá ' + r.qb + '% – ' + r.qa + '%';
        r.traders.forEach(function (t, i) {
          var n = 'Khách ' + (i + 1) + (t.informed ? ' (biết tin)' : ' (nhà đầu tư lẻ)');
          if (t.informed) {
            if (P > r.qa + 1) { pnl += (r.qa - P) * t.isize; hits++; lines.push(n + ' mua ' + t.isize + ' lô ở ' + r.qa + '%.'); }
            else if (P < r.qb - 1) { pnl += (P - r.qb) * t.isize; hits++; lines.push(n + ' bán ' + t.isize + ' lô ở ' + r.qb + '%.'); }
            else lines.push(n + ' thấy giá hợp lý, không giao dịch.');
          } else if (w > FC.noise_max) lines.push(n + ' chê độ rộng quá lớn, bỏ đi.');
          else if (t.side === 'buy') { pnl += (r.qa - P) * t.size; lines.push(n + ' mua ' + t.size + ' lô ở ' + r.qa + '%.'); }
          else { pnl += (P - r.qb) * t.size; lines.push(n + ' bán ' + t.size + ' lô ở ' + r.qb + '%.'); }
        });
        lines.push('Xác suất thật ≈ ' + n2(P, 0) + '% (theo Bayes: ' + n2(r.post, 1) + '%). Lãi/lỗ tính theo xác suất thật: ' + (pnl >= 0 ? 'lãi ' : 'lỗ ') + num(Math.abs(Math.round(pnl * unit / 1000) * 1000)) + 'đ.');
        run.fcDev = run.fcDev || []; run.fcDev.push(Math.abs(mid - r.post));
        if (hits) { fx.bi_bat = hits; who = 'khi'; note = FC.notes.picked_off; }
        else note = w > FC.noise_max ? FC.notes.too_wide : FC.notes.good;
        fx.lai_lo = Math.round(pnl * unit / 1000) * 1000;
        var dev = Math.round(run.fcDev.reduce(function (a, b) { return a + b; }, 0) / run.fcDev.length * 10) / 10;
        if (dev !== run.v.lech) fx.lech = tidy(dev - run.v.lech);
      }
      var applied = {}; apply(fx, applied);
      Object.keys(applied).forEach(function (k) { run.delta[k] = tidy((run.delta[k] || 0) + applied[k]); });
      run.lastFx = applied; run.hit = feel(applied);
      run.story = { lines: lines, note: note, who: who }; run.picked = 1;
      run.log.push({ at: st.at, title: st.title, label: label, fx: applied });
      renderStep(); var nb = $('[data-gm-next]', root); if (nb) nb.focus();
    }

    // ---- game Quản lý vốn (Cao hay thấp): đặt bao nhiêu % vốn theo lợi thế, chấm theo Kelly
    var KL = G.kelly || {};
    function klStart() {
      var R = run.luck, deck = [];
      for (var c = 1; c <= (KL.cards || 13); c++) deck.push(c);
      for (var i = deck.length - 1; i > 0; i--) { var j = Math.floor(R() * (i + 1)), t = deck[i]; deck[i] = deck[j]; deck[j] = t; }
      return { deck: deck, i: 0, side: null, pct: null, hist: [], scores: [] };
    }
    function klOdds(k) {
      var cur = k.deck[k.i], left = k.deck.slice(k.i + 1), hi = left.filter(function (c) { return c > cur; }).length, lo = left.length - hi;
      return { cur: cur, hi: hi, lo: lo, n: left.length, f: Math.abs(hi - lo) / left.length, best: hi >= lo ? 'hi' : 'lo' };
    }
    function klBox(st) {
      var k = run.kl, peek = run.helpAt === run.pi, total = KL.cards - 1;
      if (k.i >= total) return '<div class="kl"><p class="gm-timeout strong">Hết bộ thẻ! Vốn cuối: ' + num(run.v.von) + 'đ.</p>' + klHist(k) + '</div>';
      var o = klOdds(k), pcts = KL.stakes || [0, 10, 25, 50, 75, 100];
      return '<div class="kl"><p class="sv-count">Quyết định ' + (k.i + 1) + '/' + total + '</p>' +
        '<div class="kl-row"><span class="mk-card is-up kl-cur">' + o.cur + '</span><div class="kl-count"><span>Còn ' + o.n + ' thẻ: <strong>' + o.hi + '</strong> thẻ cao hơn · <strong>' + o.lo + '</strong> thẻ thấp hơn</span>' +
        '<span class="xsmall muted">Đúng hướng: vốn bỏ ra được nhân đôi. Sai hướng: mất số vốn đó.</span></div></div>' +
        '<div class="chips"><button type="button" class="chip" data-kl-side="hi" aria-pressed="' + (k.side === 'hi') + '">▲ Thẻ sau cao hơn</button><button type="button" class="chip" data-kl-side="lo" aria-pressed="' + (k.side === 'lo') + '">▼ Thẻ sau thấp hơn</button></div>' +
        '<fieldset class="gm-field"><legend class="small strong">Giải ngân bao nhiêu % vốn hiện có?</legend><div class="chips">' + pcts.map(function (p) {
          return '<button type="button" class="chip chip-sm" data-kl-pct="' + p + '" aria-pressed="' + (k.pct === p) + '">' + p + '%</button>'; }).join('') + '</div></fieldset>' +
        (peek ? '<p class="gm-peek small">' + mascotArt('dsoc-explain', 28) + 'Xác suất ' + (o.best === 'hi' ? 'cao hơn' : 'thấp hơn') + ' = ' + Math.max(o.hi, o.lo) + '/' + o.n + '. Kelly: tỷ trọng = (thắng − thua) / tổng = ' + Math.abs(o.hi - o.lo) + '/' + o.n + ' ≈ <strong>' + Math.round(o.f * 100) + '%</strong>.</p>' : '') +
        '<div class="btn-row"><button type="button" class="btn btn-primary" data-kl-go' + (k.side && k.pct != null ? '' : ' disabled') + '>Xác nhận</button>' +
        (run.help > 0 ? '<button type="button" class="gm-help" data-gm-help>' + mascotArt('dsoc-explain', 28) + 'Hỏi DSóC (còn ' + run.help + ')</button>' : '') + '</div>' +
        (k.last ? '<p class="gm-flash ' + (k.last.win ? 'is-ok' : k.last.pct ? 'is-no' : '') + '">' + esc(k.last.text) + '</p>' : '') + klHist(k) + '</div>';
    }
    function klHist(k) {
      return k.hist.length ? '<ol class="kl-hist">' + k.hist.map(function (h) { return '<li class="' + (h.win ? 'is-ok' : h.pct ? 'is-no' : '') + '">' + h.cur + (h.side === 'hi' ? ' ▲ ' : ' ▼ ') + h.nxt + ' · ' + h.pct + '% · Kelly ' + h.kelly + '%</li>'; }).join('') + '</ol>' : '';
    }
    function klGo(st) {
      var k = run.kl, o = klOdds(k), nxt = k.deck[k.i + 1], win = (k.side === 'hi') === (nxt > o.cur), stake = Math.round(run.v.von * k.pct / 100 / 1000) * 1000;
      var fSigned = (k.side === o.best ? 1 : -1) * k.pct / 100, sc = Math.max(0, 100 - Math.abs(fSigned - o.f) * 100);
      run.prev = snapshot();
      var fx = { von: win ? stake : -stake };
      if (run.v.von + fx.von < run.v.von_min) fx.von_min = run.v.von + fx.von - run.v.von_min;
      k.scores.push(sc);
      var avg = Math.round(k.scores.reduce(function (a, b) { return a + b; }, 0) / k.scores.length);
      if (avg !== run.v.kelly) fx.kelly = avg - run.v.kelly;
      if (k.pct === 100) run.flags['tat-tay'] = (run.flags['tat-tay'] || 0) + 1;
      if (o.f === 0 && k.pct > 0) run.flags['khong-loi-the'] = (run.flags['khong-loi-the'] || 0) + 1;
      var applied = {}; apply(fx, applied);
      Object.keys(applied).forEach(function (x) { run.delta[x] = tidy((run.delta[x] || 0) + applied[x]); });
      k.hist.push({ cur: o.cur, nxt: nxt, side: k.side, pct: k.pct, win: win && k.pct > 0, kelly: Math.round(o.f * 100) });
      k.last = { win: win && k.pct > 0, pct: k.pct, text: 'Thẻ tiếp theo: ' + nxt + '. ' + (k.pct === 0 ? 'Bạn đứng ngoài.' : (win ? 'Đúng hướng, +' : 'Sai hướng, −') + num(stake) + 'đ.') + ' Kelly gợi ý ' + Math.round(o.f * 100) + '% vốn cho cửa ' + (o.best === 'hi' ? 'cao hơn' : 'thấp hơn') + '.' };
      beep(win && k.pct > 0 ? 'good' : k.pct > 0 ? 'bad' : 'tick');
      k.i++; k.side = null; k.pct = null;
      if (k.i >= KL.cards - 1 || run.v.von <= 0) {
        run.picked = 1; k.i = KL.cards - 1;
        run.log.push({ at: st.at, title: st.title, label: 'Vốn cuối ' + num(run.v.von) + 'đ, điểm quản lý vốn ' + run.v.kelly, fx: {} });
        run.story = { lines: [], note: run.v.kelly >= 70 ? KL.notes.good : KL.notes.bad, who: run.v.kelly >= 70 ? 'dsoc' : 'khi' };
      }
      renderStep();
      var f = $('[data-kl-side]', root) || $('[data-gm-next]', root); if (f) f.focus();
    }

    // ---- game vòng quay: cửa hàng bảo hiểm đầu năm + mỗi tháng một lượt quay
    function hasCover(id) { return !!run.flags[id]; }
    function roleHas(it) { return run.role && (run.role.has || []).indexOf(it.id) >= 0; }
    function shopBox(st) {
      var done = run.picked !== null, peek = run.helpAt === run.pi, total = 0;
      st.shop.forEach(function (it) { if (run.cart[it.id] && !roleHas(it)) total += it.price; });
      return '<div class="gm-shop"><ul class="gm-items">' + st.shop.map(function (it) {
        var have = roleHas(it), on = have || !!run.cart[it.id];
        return '<li class="gm-item' + (on ? ' is-on' : '') + '"><label><input type="checkbox" data-buy="' + it.id + '"' + (on ? ' checked' : '') + (have || done ? ' disabled' : '') + '>' +
          '<span class="gm-item-body"><strong>' + esc(it.name) + '</strong>' + (it.tag ? ' <span class="gm-legal is-over">' + esc(it.tag) + '</span>' : '') +
          '<span class="small">' + esc(it.desc || '') + '</span>' + (peek && !done && it.hint ? '<span class="xsmall gm-hint">DSóC: ' + esc(it.hint) + '</span>' : '') + '</span>' +
          '<span class="gm-price">' + (have ? 'Công ty đã đóng' : num(it.price) + 'đ/năm') + '</span></label></li>';
      }).join('') + '</ul><div class="gm-loan-sum"><span>Tổng phí bạn đóng <strong>' + num(total) + 'đ</strong></span><span>Tiền tiết kiệm còn <strong>' + num(Math.max(0, run.v.tien - total)) + 'đ</strong></span></div>' +
        (done ? '' : '<div class="btn-row"><button type="button" class="btn btn-primary" data-shop-go>Chốt gói bảo hiểm</button></div>') + '</div>';
    }
    function buy(st) {
      var total = 0, names = [];
      run.prev = snapshot();
      st.shop.forEach(function (it) {
        if (roleHas(it)) return;
        if (run.cart[it.id]) { total += it.price; names.push(it.name); run.flags[it.id] = true; }
      });
      if (!names.length) run.flags['khong-mua'] = true;
      var fx = {};
      apply({ tien: -total, phi_bh: total }, fx);
      Object.keys(fx).forEach(function (k) { run.delta[k] = tidy((run.delta[k] || 0) + fx[k]); });
      run.lastFx = fx; run.hit = false;
      run.story = { lines: [names.length ? 'Bạn mua: ' + names.join(', ') + '.' : 'Bạn không mua thêm bảo hiểm nào. Liều ăn nhiều?'], note: st.note, who: st.who || 'dsoc' };
      run.picked = 1;
      run.log.push({ at: st.at, title: st.title, label: names.length ? names.join(', ') : 'Không mua', fx: fx });
      renderStep();
      var nb = $('[data-gm-next]', root); if (nb) nb.focus();
    }
    var WCOL = { calm: ['#eafff4', '#8cffcc'], good: ['#2ad03d'], bad: ['#ffd25a', '#ff9a85', '#f7c08a'] };
    function wheelSegs() {
      var tot = 0, a = 0, n = { calm: 0, good: 0, bad: 0 };
      G.wheel.forEach(function (w) { tot += w.weight; });
      return G.wheel.map(function (w) {
        var span = w.weight / tot * 360, c = WCOL[w.tone][n[w.tone]++ % WCOL[w.tone].length], seg = { w: w, from: a, to: a + span, mid: a + span / 2, color: c, pct: w.weight / tot * 100 };
        a += span; return seg;
      });
    }
    function wheelBox(st) {
      var segs = wheelSegs(), grad = segs.map(function (g) { return g.color + ' ' + g.from.toFixed(2) + 'deg ' + g.to.toFixed(2) + 'deg'; }).join(', ');
      var res = run.spun, ang = run.wheelAngle || 0;
      return '<div class="gm-wheel-wrap"><div class="gm-wheel" aria-hidden="true"><span class="gm-pointer"></span>' +
        '<div class="gm-disc' + (run.spinning ? ' is-spinning' : '') + '" style="background:conic-gradient(' + grad + ');transform:rotate(' + ang + 'deg)">' +
        segs.map(function (g) { return g.pct >= 3 ? '<span class="gm-wicon" style="transform:rotate(' + g.mid.toFixed(1) + 'deg) translateY(-41%) rotate(' + (-g.mid).toFixed(1) + 'deg)">' + g.w.icon + '</span>' : ''; }).join('') +
        '</div><span class="gm-hub"></span></div>' +
        '<ul class="gm-legend">' + segs.map(function (g) {
          return '<li' + (res && res.w.id === g.w.id ? ' class="is-hit"' : '') + '><span class="gm-swatch" style="background:' + g.color + '"></span>' + g.w.icon + ' ' + esc(g.w.label) + ' <span class="xsmall muted">' + num(g.pct, g.pct < 1 ? 1 : 0) + '%</span></li>';
        }).join('') + '</ul></div>' +
        (res || run.spinning ? '' : '<div class="btn-row"><button type="button" class="btn btn-primary gm-spin" data-spin>Quay!</button><span class="small muted">Diện tích mỗi ô đúng bằng khả năng xảy ra.</span></div>');
    }
    function spin(st) {
      var segs = wheelSegs(), r = run.luck() * 360, seg = segs.filter(function (g) { return r >= g.from && r < g.to; })[0] || segs[0], w = seg.w;
      var prev = run.wheelAngle || 0, land = seg.from + (seg.to - seg.from) * (0.2 + 0.6 * run.luck());
      run.wheelAngle = prev + 360 * 4 + ((360 - land - prev % 360) % 360 + 360) % 360;
      run.prev = snapshot();
      var lines = [], fx = {};
      if (w.gain) { apply({ tien: w.gain }, fx); lines.push('Bạn nhận thêm ' + num(w.gain) + 'đ.'); }
      else if (w.cost) {
        var rest = w.cost;
        lines.push('Chi phí: ' + num(w.cost) + 'đ.');
        (w.covers || []).forEach(function (cv) {
          if (!hasCover(cv.by) || rest <= 0) return;
          var paid = Math.round(rest * cv.pct / 1000) * 1000; rest -= paid;
          lines.push('✓ ' + cv.label + ': −' + num(paid) + 'đ');
        });
        var missed = (w.covers || []).filter(function (cv) { return !hasCover(cv.by); }).map(function (cv) { return cv.label; });
        if (rest > 0 && missed.length && rest === w.cost) lines.push('Bạn không có bảo hiểm nào chi trả cho chuyện này.');
        lines.push(rest > 0 ? 'Bạn tự trả ' + num(rest) + 'đ.' : 'Bạn không mất đồng nào.');
        if (rest > 0) apply({ tien: -rest }, fx);
      }
      Object.keys(fx).forEach(function (k) { run.delta[k] = tidy((run.delta[k] || 0) + fx[k]); });
      run.lastFx = fx;
      run.log.push({ at: st.at, title: w.icon + ' ' + w.title, label: '', fx: fx });
      run.failed = failed();
      run.spinning = true;
      var disc = $('.gm-disc', root), sb = $('[data-spin]', root);
      if (sb) sb.disabled = true;
      beep('dice');
      var finish = function () {
        run.spinning = false; run.spun = seg; run.picked = 1;
        run.story = { lines: lines, note: w.note, who: w.who || 'dsoc', head: w.title, text: w.text };
        run.hit = feel(fx);
        renderStep();
        var nb = $('[data-gm-next]', root); if (nb) nb.focus();
      };
      if (REDUCED || !disc) return finish();
      disc.classList.add('is-spinning');
      disc.style.transform = 'rotate(' + run.wheelAngle + 'deg)';
      setTimeout(finish, 2300);
    }

    // ---- một tình huống
    function renderStep() {
      var st = steps[run.plan[run.pi]], done = run.picked !== null || (!st.choices && !st.loan && !st.shop && !st.spin && !st.speed && !st.market && !st.etf && !st.forecast && !st.kelly), lv = moodLevel(), left = G.total - st.at;
      if (st.spin) { run.spun = run.picked !== null ? run.spun : null; }
      var picked = st.loan || st.shop || st.spin || st.speed || st.market || st.etf || st.forecast || st.kelly ? null : run.picked === 'timeout' ? st.timeout : run.picked !== null ? st.choices[run.picked] : null, peek = run.helpAt === run.pi;
      var html = '<div class="gm-bar">' + (lv ? '<div class="gm-mood">' + mascotArt(lv.art, 52) + '<span class="small strong">' + esc(lv.say) + '</span></div>' : '') + soundBtn() + '</div>' +
        '<div class="gm-top"><p class="sv-count">' + esc(G.unit) + ' ' + st.at + '/' + G.total + (run.role ? ' · ' + esc(run.role.name) : '') + ' · ' + esc(run.level.name) +
        (run.mode === 'week' ? ' · Thử thách tuần' : run.mode === 'dare' ? ' · Lời thách' : run.mode === 'practice' ? ' · Chơi tập' : '') +
        (G.countdown ? '<span class="gm-left">' + (left > 0 ? 'Còn ' + left + ' ' + esc(G.unit.toLowerCase()) + ' ' + esc(G.countdown) : 'Mốc cuối!') + '</span>' : '') + '</p>' + calendar(st.at) + '</div>' +
        hud(run.delta, run.prev) +
        '<div class="gm-card' + (run.hit && !REDUCED ? ' is-hit' : '') + '"><div class="gm-stage">' +
        (st.phone ? phone(st.phone) : st.scene ? '<img class="gm-scene" src="' + BASE + '/img/game/' + esc(st.scene) + '.svg" width="120" height="90" alt="">' : '') +
        '<div class="gm-story"><h2 class="h3 gm-title" tabindex="-1">' + esc(st.spin && run.story && run.spun ? run.spun.w.icon + ' ' + run.story.head : st.title) + '</h2><p>' +
          esc(st.spin ? (run.spun ? run.story.text : 'Tháng này bạn để dành thêm ' + num(run.role ? run.role.income : G.income) + 'đ. Quay vòng xem có chuyện gì xảy ra không.') : st.text) + '</p>' +
        (st.loan ? '<p class="small strong">Cần vay: ' + num(st.loan.need) + 'đ</p>' : '') +
        (st.auto && (st.choices || st.loan) ? '<p class="gm-shock"><span class="xsmall strong">Tác động ngay:</span> ' + chips(st.auto) + '</p>' : '') + '</div></div>';
      if (st.etf || st.forecast || st.kelly) {
        html += st.etf ? etfBox(st) : st.forecast ? fcBox(st) : klBox(st);
        if (!done && !st.kelly && run.help > 0) html += '<button type="button" class="gm-help" data-gm-help>' + mascotArt('dsoc-explain', 28) + (st.etf ? 'Hỏi DSóC: cách tính NAV' : 'Hỏi DSóC: cập nhật xác suất') + ' (còn ' + run.help + ' lượt)</button>';
        if (run.story && done) html += '<div class="gm-fb">' + (run.story.lines.length ? '<ul class="gm-story-lines">' + run.story.lines.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul>' : '') + chips(run.lastFx) + say(run.story.who, run.story.note) + '</div>';
      } else if (st.market) {
        html += marketBox(st);
        if (!done && run.help > 0) html += '<button type="button" class="gm-help" data-gm-help>' + mascotArt('dsoc-explain', 28) + 'Hỏi DSóC: cách tính giá trị kỳ vọng (còn ' + run.help + ' lượt)</button>';
        if (run.story && done) html += '<div class="gm-fb"><ul class="gm-story-lines">' + run.story.lines.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul>' + chips(run.lastFx) + say(run.story.who, run.story.note) + '</div>';
      } else if (st.speed) {
        html += speedBox(st);
      } else if (st.shop || st.spin) {
        html += st.shop ? shopBox(st) : wheelBox(st);
        if (st.shop && !done && run.help > 0) html += '<button type="button" class="gm-help" data-gm-help>' + mascotArt('dsoc-explain', 28) + 'Hỏi DSóC: nên mua loại nào? (còn ' + run.help + ' lượt)</button>';
        if (run.story && done) html += '<div class="gm-fb"><ul class="gm-story-lines">' + run.story.lines.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul>' + (Object.keys(run.lastFx || {}).length ? chips(run.lastFx) : '') + say(run.story.who, run.story.note) + '</div>';
      } else if (st.loan) {
        html += loanBox(st);
        if (!done && run.help > 0) html += '<button type="button" class="gm-help" data-gm-help>' + mascotArt('dsoc-explain', 28) + 'Nhờ DSóC soi hồ sơ khách (còn ' + run.help + ' lượt)</button>';
        if (run.story) html += '<div class="gm-fb"><ul class="gm-story-lines">' + run.story.lines.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul>' + chips(run.lastFx) + say(run.story.who, run.story.note) + '</div>';
      } else if (!st.choices) {
        html += say(st.who, st.note);
      } else {
        if (st.timer && !done && run.deadline) html += '<div class="gm-timer" role="timer" aria-live="off"><span class="bar"><span data-gm-tbar></span></span><span class="small strong" data-gm-tleft>' + Math.round(st.timer * (run.level.timer || 1)) + ' giây</span></div>';
        html += '<div class="gm-opts">' + st.choices.map(function (c, k) {
          var miss = run.picked === null ? shortfall(c.fx) : 0, cls = run.picked === k ? ' is-picked' : '';
          return '<button type="button" class="gm-opt' + cls + '" data-c="' + k + '"' + (run.picked !== null ? ' disabled' : '') + '>' +
            '<strong>' + esc(c.label) + '</strong>' + (c.sub ? '<span class="small muted">' + esc(c.sub) + '</span>' : '') +
            (miss ? '<span class="xsmall gm-warn">Thiếu ' + num(miss) + 'đ, phải vay nóng bạn bè</span>' : '') +
            (peek && run.picked === null ? chips(c.fx) + (c.outcomes ? '<span class="xsmall gm-risk">🎲 Có thể phát sinh bất ngờ</span>' : '') : '') + '</button>';
        }).join('') + '</div>';
        if (run.picked === 'timeout') html += '<p class="gm-timeout strong">⏰ ' + esc(st.timeout.label) + '</p>';
        if (!done && run.help > 0) html += '<button type="button" class="gm-help" data-gm-help>' + mascotArt('dsoc-explain', 28) + 'Hỏi DSóC: xem trước tác động (còn ' + run.help + ' lượt)</button>';
        if (picked) html += '<div class="gm-fb">' + chips(run.lastFx) + say(picked.who, picked.note) +
          (run.outcome ? '<div class="gm-luck"><span class="gm-dice" aria-hidden="true">🎲</span><p><strong>' + esc(run.outcome.label || 'Bất ngờ!') + '</strong> ' + esc(run.outcome.note) + '</p></div>' : '') + '</div>';
      }
      if (done) html += '<button type="button" class="btn btn-primary" data-gm-next>' + (run.failed ? 'Xem kết quả' : 'Tiếp tục') + '</button>';
      root.innerHTML = html + '</div>';
      countUp();
      bindSound();
      $$('[data-c]', root).forEach(function (b) {
        b.addEventListener('click', function () { run.picked = +b.getAttribute('data-c'); choose(st.choices[run.picked]); });
      });
      $$('[data-ln]', root).forEach(function (b) {
        b.addEventListener('click', function () { run.loanSel[b.getAttribute('data-ln')] = +b.getAttribute('data-v'); run.prev = null; renderStep(); var f = $('[data-ln="' + b.getAttribute('data-ln') + '"][data-v="' + b.getAttribute('data-v') + '"]', root); if (f) f.focus(); });
      });
      $$('[data-ln-b]', root).forEach(function (b) {
        b.addEventListener('change', function () { run.loanSel[b.getAttribute('data-ln-b')] = b.checked; run.prev = null; renderStep(); var f = $('[data-ln-b="' + b.getAttribute('data-ln-b') + '"]', root); if (f) f.focus(); });
      });
      $$('[data-ln-go]', root).forEach(function (b) { b.addEventListener('click', function () { lend(st, b.getAttribute('data-ln-go') === '1'); }); });
      $$('[data-buy]', root).forEach(function (b) {
        b.addEventListener('change', function () { run.cart[b.getAttribute('data-buy')] = b.checked; run.prev = null; renderStep(); var f = $('[data-buy="' + b.getAttribute('data-buy') + '"]', root); if (f) f.focus(); });
      });
      var sg = $('[data-shop-go]', root); if (sg) sg.addEventListener('click', function () { buy(st); });
      var sp = $('[data-spin]', root); if (sp) sp.addEventListener('click', function () { spin(st); });
      $$('[data-mk-u]', root).forEach(function (b) { b.addEventListener('click', function () { run.mk.units = +b.getAttribute('data-mk-u'); run.prev = null; renderStep(); var f = $('[data-mk-u="' + b.getAttribute('data-mk-u') + '"]', root); if (f) f.focus(); }); });
      $$('[data-mk-q]', root).forEach(function (b) {
        b.addEventListener('click', function () {
          var p = b.getAttribute('data-mk-q').split(':'); run.mk[p[0]] = Math.max(1, Math.min(40, run.mk[p[0]] + (+p[1]))); run.prev = null; renderStep();
          var f = $('[data-mk-q="' + b.getAttribute('data-mk-q') + '"]', root); if (f) f.focus();
        });
      });
      $$('[data-mk]', root).forEach(function (b) { b.addEventListener('click', function () { mkSettle(st, b.getAttribute('data-mk') === 'quote' ? 'quote' : b.getAttribute('data-mk')); }); });
      $$('[data-et-u]', root).forEach(function (b) { b.addEventListener('click', function () { run.et.units = +b.getAttribute('data-et-u'); run.prev = null; renderStep(); var f = $('[data-et-u="' + b.getAttribute('data-et-u') + '"]', root); if (f) f.focus(); }); });
      $$('[data-et]', root).forEach(function (b) { b.addEventListener('click', function () { etfSettle(st, b.getAttribute('data-et')); }); });
      $$('[data-fc-q]', root).forEach(function (b) {
        b.addEventListener('click', function () {
          var p = b.getAttribute('data-fc-q').split(':'); run.fc[p[0]] = Math.max(0, Math.min(100, run.fc[p[0]] + (+p[1]))); run.prev = null; renderStep();
          var f = $('[data-fc-q="' + b.getAttribute('data-fc-q') + '"]', root); if (f) f.focus();
        });
      });
      var fq = $('[data-fc="quote"]', root); if (fq) fq.addEventListener('click', function () { fcSettle(st, 'quote'); });
      $$('[data-kl-side]', root).forEach(function (b) { b.addEventListener('click', function () { run.kl.side = b.getAttribute('data-kl-side'); run.prev = null; renderStep(); var f = $('[data-kl-side="' + run.kl.side + '"]', root); if (f) f.focus(); }); });
      $$('[data-kl-pct]', root).forEach(function (b) { b.addEventListener('click', function () { run.kl.pct = +b.getAttribute('data-kl-pct'); run.prev = null; renderStep(); var f = $('[data-kl-pct="' + run.kl.pct + '"]', root); if (f) f.focus(); }); });
      var kg = $('[data-kl-go]', root); if (kg) kg.addEventListener('click', function () { klGo(st); });
      if ((st.etf || st.forecast) && !done && run.deadline) {
        var ebar = $('[data-gm-tbar]', root), etxt = $('[data-gm-tleft]', root), etot = st.timer * (run.level.timer || 1), elast = null;
        var etick = function () {
          var ms = Math.max(0, run.deadline - Date.now()), sec = Math.ceil(ms / 1000);
          ebar.style.width = (ms / (etot * 10)) + '%'; etxt.textContent = sec + ' giây';
          if (sec !== elast && sec <= 3 && sec > 0) beep('tick');
          elast = sec;
          if (ms <= 0) (st.etf ? etfSettle : fcSettle)(st, 'timeout');
        };
        clearTimer(); etick(); if (run.picked === null) timerId = setInterval(etick, 100);
      }
      if (st.market && !done && run.deadline) {
        var mbar = $('[data-gm-tbar]', root), mtxt = $('[data-gm-tleft]', root), mtot = st.timer * (run.level.timer || 1), mlast = null;
        var mtick = function () {
          var ms = Math.max(0, run.deadline - Date.now()), sec = Math.ceil(ms / 1000);
          mbar.style.width = (ms / (mtot * 10)) + '%'; mtxt.textContent = sec + ' giây';
          if (sec !== mlast && sec <= 3 && sec > 0) beep('tick');
          mlast = sec;
          if (ms <= 0) mkSettle(st, 'timeout');
        };
        clearTimer(); mtick(); if (run.picked === null) timerId = setInterval(mtick, 100);
      }
      var ss = $('[data-sp-start]', root);
      if (ss) ss.addEventListener('click', function () { run.sq.started = true; run.sq.deadline = Date.now() + run.sq.total * 1000; run.sq.cur = makeQ(); renderStep(); var f = $('[data-q]', root); if (f) f.focus(); });
      $$('[data-q]', root).forEach(function (b) { b.addEventListener('click', function () { answer(+b.getAttribute('data-q')); var f = $('[data-q="' + b.getAttribute('data-q') + '"]', root); if (f) f.focus(); }); });
      if (st.speed && run.sq.started && !run.sq.over && !run.sq.limit) {
        var sbar = $('[data-gm-tbar]', root), stxt = $('[data-gm-tleft]', root), slast = null;
        var stick = function () {
          var ms = Math.max(0, run.sq.deadline - Date.now()), sec = Math.ceil(ms / 1000);
          sbar.style.width = Math.min(100, ms / (run.sq.total * 10)) + '%'; stxt.textContent = sec + ' giây';
          if (sec !== slast && sec <= 5 && sec > 0) beep('tick');
          slast = sec;
          if (ms <= 0) speedEnd();
        };
        clearTimer(); stick(); if (!run.sq.over) timerId = setInterval(stick, 100);
      }
      var hb = $('[data-gm-help]', root);
      if (hb) hb.addEventListener('click', function () { run.help--; run.helpAt = run.pi; run.prev = null; renderStep(); });
      var nb = $('[data-gm-next]', root);
      if (nb) nb.addEventListener('click', next);
      if (st.timer && !done && st.choices && run.deadline) {
        var bar = $('[data-gm-tbar]', root), txt = $('[data-gm-tleft]', root), lastSec = null, total = st.timer * (run.level.timer || 1);
        var tick = function () {
          var ms = Math.max(0, run.deadline - Date.now()), sec = Math.ceil(ms / 1000);
          bar.style.width = (ms / (total * 10)) + '%';
          txt.textContent = sec + ' giây';
          if (sec !== lastSec && sec <= 3 && sec > 0) beep('tick');
          lastSec = sec;
          if (ms <= 0) { run.picked = 'timeout'; choose(st.timeout); }
        };
        clearTimer(); tick(); if (run.picked === null) timerId = setInterval(tick, 100);
      }
    }
    // ---- pháo giấy khi về đích
    function confetti() {
      if (REDUCED) return;
      var box = document.createElement('div'), colors = ['#2ad03d', '#8cffcc', '#1bbe72', '#ffd25a', '#e8553e', '#272d2b'];
      box.className = 'gm-confetti'; box.setAttribute('aria-hidden', 'true');
      for (var i = 0; i < 60; i++) {
        var p = document.createElement('span');
        p.style.left = Math.random() * 100 + '%'; p.style.background = colors[i % colors.length];
        p.style.animationDelay = (Math.random() * .6) + 's'; p.style.animationDuration = (1.6 + Math.random() * 1.4) + 's';
        p.style.setProperty('--x', (Math.random() * 160 - 80) + 'px'); p.style.setProperty('--r', (Math.random() * 720 - 360) + 'deg');
        box.appendChild(p);
      }
      root.appendChild(box);
      setTimeout(function () { box.remove(); }, 3600);
    }
    // ---- ảnh kết quả (1080×1080) để chia sẻ Facebook, Zalo
    function wrap(ctx, text, x, y, maxW, lh) {
      var words = String(text).split(' '), line = '';
      words.forEach(function (w) {
        var t = line ? line + ' ' + w : w;
        if (ctx.measureText(t).width > maxW && line) { ctx.fillText(line, x, y); y += lh; line = w; } else line = t;
      });
      if (line) ctx.fillText(line, x, y);
      return y + lh;
    }
    function cardImage(res) {
      var F = '"Plus Jakarta Sans", system-ui, sans-serif', c = document.createElement('canvas'), ctx = c.getContext('2d');
      c.width = 1080; c.height = 1080;
      var fontsReady = document.fonts && document.fonts.load ? Promise.all([document.fonts.load('700 40px "Plus Jakarta Sans"'), document.fonts.load('400 40px "Plus Jakarta Sans"')]).catch(function () {}) : Promise.resolve();
      var a = MASCOT.assets[res.end.art], img = new Image();
      var imgReady = new Promise(function (ok) { if (!a) return ok(); img.onload = ok; img.onerror = function () { a = null; ok(); }; img.src = BASE + '/img/mascot/' + a.file; });
      return Promise.all([fontsReady, imgReady]).then(function () {
        ctx.fillStyle = '#1d4130'; ctx.fillRect(0, 0, 1080, 1080);
        ctx.fillStyle = '#2ad03d'; ctx.fillRect(0, 0, 1080, 96);
        ctx.fillStyle = '#272d2b'; ctx.font = '700 34px ' + F; ctx.textBaseline = 'middle';
        ctx.fillText('DSC TÀI CHÍNH SỐ · TRÒ CHƠI', 64, 50);
        ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = '#ffffff'; ctx.font = '700 52px ' + F;
        var y = wrap(ctx, G.title, 64, 190, 952, 62);
        ctx.fillStyle = '#8cffcc'; ctx.font = '400 32px ' + F;
        ctx.fillText((run.role ? 'Vai ' + run.role.name + ' · ' : '') + 'Mức ' + run.level.name + (run.mode === 'week' ? ' · Thử thách tuần' : ''), 64, y); y += 30;
        if (a) {
          var w = img.naturalWidth, h = img.naturalHeight;
          if (a.cell != null) ctx.drawImage(img, (a.cell % 4) * w / 4, Math.floor(a.cell / 4) * h / 2, w / 4, h / 2, 690, y, 330, 330);
          else ctx.drawImage(img, 720, y + 20, 280, 280);
        }
        ctx.fillStyle = '#8cffcc'; ctx.font = '700 30px ' + F; ctx.fillText('DANH HIỆU', 64, y + 60);
        ctx.fillStyle = '#ffffff'; ctx.font = '700 72px ' + F;
        var y2 = wrap(ctx, res.title ? res.title.t.title : res.end.title, 64, y + 140, 600, 82);
        ctx.font = '400 30px ' + F; ctx.fillStyle = '#d9fff0';
        y2 = wrap(ctx, res.title ? res.title.t.desc || '' : res.end.text, 64, y2 + 4, 600, 40);
        y = Math.max(y2, y + 360) + 30;
        var score = fmtN(res.score);
        ctx.fillStyle = '#2ad03d'; ctx.font = '700 88px ' + F; ctx.fillText(score, 64, y + 70);
        var sw = ctx.measureText(score).width;
        ctx.fillStyle = '#ffffff'; ctx.font = '700 36px ' + F; ctx.fillText('điểm · ' + res.met + '/' + G.goals.length + ' mục tiêu', 64 + sw + 16, y + 70);
        y += 120; ctx.font = '400 30px ' + F;
        G.goals.forEach(function (g) {
          var ok = !run.failed && goalMet(g);
          ctx.fillStyle = ok ? '#2ad03d' : '#ff8a75'; ctx.fillText(ok ? '✓' : '✗', 64, y);
          ctx.fillStyle = '#ffffff'; ctx.fillText(g.label, 104, y); y += 46;
        });
        var foot = 'Bạn có làm tốt hơn? Chơi tại ' + location.host + BASE + '/tro-choi', fs = 32;
        ctx.fillStyle = '#8cffcc'; ctx.fillRect(0, 990, 1080, 90);
        ctx.fillStyle = '#272d2b'; ctx.textBaseline = 'middle';
        do { ctx.font = '700 ' + fs + 'px ' + F; fs -= 2; } while (ctx.measureText(foot).width > 952 && fs > 18);
        ctx.fillText(foot, 64, 1035);
        return new Promise(function (ok) { c.toBlob(ok, 'image/png'); });
      });
    }
    function dareLink(res) {
      return location.origin + location.pathname + '?thach=' + run.seed.toString(36) + '.' + (run.role ? run.role.id : 'x') + '.' + run.level.id + '.' + res.score + '.' + (res.title ? res.title.i : 0);
    }
    function share(text, url) {
      if (navigator.share) { navigator.share({ title: G.title, text: text, url: url }).catch(function () {}); return; }
      var all = text + '\n' + url;
      (navigator.clipboard ? navigator.clipboard.writeText(all) : Promise.reject()).then(function () { toast('Đã sao chép, dán vào Facebook, Zalo hay Messenger nhé.'); }, function () { toast(all); });
    }
    // ---- tổng kết: điểm, kỷ lục, danh hiệu (bộ sưu tập), mở khoá cấp độ
    function renderEnd() {
      clearTimer();
      var met = run.failed ? 0 : goalsNow(), all = !run.failed && met === G.goals.length;
      var end = run.failed && G.fail ? G.fail : G.endings.filter(function (e) { return met >= e.goals; })[0];
      var title = pickTitle(met), score = computeScore(met), res = { met: met, end: end, title: title, score: score };
      var PR = run.mode === 'practice', first = REC.last !== today(), wk = weekKey(), record = !PR && score > (REC.score || 0);
      var lockedBefore = LV.filter(function (l) { return !unlocked(l); });
      REC.seen = REC.seen || { t: {} };
      var newTitle = !PR && title && !REC.seen.t[title.i];
      REC.seen.n = REC.seen.n || {};
      if (title && !PR) { REC.seen.t[title.i] = 1; REC.seen.n[title.t.title] = 1; REC.title = title.t.title; }
      if (all && !PR) { REC.allLv = REC.allLv || {}; REC.allLv[run.level.id] = true; }
      if (run.mode === 'dare' && dare && score > dare.score) S.gameStats.dareWins = (S.gameStats.dareWins || 0) + 1;
      if (run.mode === 'week') S.gameStats.weeks[wk] = 1;
      REC.plays++; REC.best = Math.max(REC.best, met); REC.all = REC.all || all; REC.last = today();
      if (record) REC.score = score;
      REC.lvBest = REC.lvBest || {};
      if (!PR) REC.lvBest[run.level.id] = Math.max(REC.lvBest[run.level.id] || 0, met);
      if (run.mode === 'week') REC.week = { key: wk, best: Math.max(met, REC.week && REC.week.key === wk ? REC.week.best || 0 : 0), score: Math.max(score, REC.week && REC.week.key === wk ? REC.week.score || 0 : 0) };
      save();
      var opened = lockedBefore.filter(unlocked);
      if (first && isMember() && G.points) addPoints(G.points, 'Chơi xong "' + G.title + '" · +' + G.points + ' Điểm DSC');
      bump('game', G.slug);
      recordDay();
      award();
      var s0 = G.stats[0], vs = '';
      if (run.mode === 'dare' && dare) vs = '<p class="gm-vs ' + (score > dare.score ? 'is-win' : score === dare.score ? 'is-draw' : 'is-lose') + '">' +
        (score > dare.score ? 'Bạn thắng lời thách! ' : score === dare.score ? 'Hoà nhau! ' : 'Bạn thua lời thách rồi. ') + 'Bạn ' + fmtN(score) + ' điểm – bạn của bạn ' + fmtN(dare.score) + ' điểm.</p>';
      var nSeen = Object.keys(REC.seen.t).length;
      root.innerHTML = '<div class="gm-end">' +
        '<div class="gm-bar"><p class="sv-count">Kết quả' + (run.role ? ' · ' + esc(run.role.name) : '') + ' · ' + esc(run.level.name) + (run.mode === 'week' ? ' · Thử thách tuần' : '') + '</p>' + soundBtn() + '</div>' +
        '<div class="gm-end-head">' + mascotArt(end.art, 104) + '<div>' +
        '<h2 class="h3 gm-title" tabindex="-1">' + esc(end.title) + '</h2><p>' + esc(end.text) + '</p></div></div>' +
        (title ? '<div class="gm-rank">' + (newTitle ? '<span class="gm-new">Mới mở khoá!</span>' : '') + '<span class="eyebrow">Danh hiệu của bạn · bộ sưu tập ' + nSeen + '/' + G.titles.length + '</span><strong>' + esc(title.t.title) + '</strong><span class="small">' + esc(title.t.desc || '') + '</span></div>' : '') + vs +
        (PR ? '<p class="gm-unlock">Đây là ván tập nên không tính kỷ lục, danh hiệu và bảng xếp hạng. Sẵn sàng thì bỏ chọn "Chơi tập" và chơi thật nhé!</p>' : '') +
        '<div class="gm-score"><p class="tv-score">' + fmtN(score) + '<span> điểm</span></p>' + (PR ? '<span class="small muted">Điểm ván tập</span>' : record ? '<span class="gm-new">Kỷ lục mới!</span>' : '<span class="small muted">Kỷ lục: ' + fmtN(REC.score || 0) + ' điểm</span>') +
          '<span class="small muted">' + met + '/' + G.goals.length + ' mục tiêu' + (run.level.mult && run.level.mult !== 1 ? ' · hệ số mức ' + esc(run.level.name) + ' ×' + num(run.level.mult, 1) : '') + '</span></div>' +
        (opened.length ? '<p class="gm-unlock">🔓 Bạn vừa mở khoá mức <strong>' + opened.map(function (l) { return esc(l.name); }).join(', ') + '</strong>. Thử sức ngay!</p>' : '') +
        '<ul class="gm-goals">' + G.goals.map(function (g) {
          var ok = !run.failed && goalMet(g);
          return '<li class="' + (ok ? 'is-ok' : 'is-no') + '"><span aria-hidden="true">' + (ok ? '✓' : '✗') + '</span> ' + esc(g.label) +
            ' <span class="small muted">(' + fmt(STAT[g.stat], run.v[g.stat]) + ')</span><span class="sr-only">' + (ok ? ' – đạt' : ' – chưa đạt') + '</span></li>';
        }).join('') + '</ul>' +
        hud(null) +
        (run.borrowed ? '<p class="small">Trong tháng bạn đã phải vay nóng <strong>' + num(run.borrowed) + 'đ</strong> vì thiếu tiền chi tiêu.</p>' : '') +
        '<p class="small">' + (isMember() ? (first && G.points ? 'Bạn nhận <strong>+' + G.points + ' Điểm DSC</strong> cho lượt chơi hôm nay.' : 'Hôm nay bạn đã nhận điểm cho game này, mai chơi tiếp nhé.')
          : '<a class="strong" href="' + BASE + '/dang-nhap/?next=' + encodeURIComponent(location.pathname) + '">Đăng nhập</a> để nhận Điểm DSC và giữ huy hiệu khi chơi.') + '</p>' +
        '<div class="btn-row"><button type="button" class="btn btn-primary" data-gm-again>Chơi lại, phá kỷ lục</button>' +
        (PR ? '' : '<button type="button" class="btn btn-dark" data-gm-dare-share>Thách bạn bè</button>') +
        '<button type="button" class="btn btn-outline" data-gm-img>Lưu ảnh kết quả</button></div>' +
        '<div class="gm-lb" data-gm-lb></div>' +
        '<div class="takeaways gm-learn"><h3 class="h4">Bài học rút ra</h3><ul>' + G.learn.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul></div>' +
        (G.reveal ? '<div class="gm-reveal"><h3 class="h4">Ngoài đời thì sao?</h3><p>' + esc(G.reveal) + '</p></div>' : '') +
        ((G.lessons && G.lessons.length) || G.path ? '<h3 class="h4">Học tiếp</h3><ul class="link-list">' +
          (G.lessons || []).map(function (l) { return '<li><a href="' + l.url + '">' + esc(l.title) + '</a><span class="small muted">Bài học miễn phí</span></li>'; }).join('') +
          (G.path ? '<li><a href="' + G.path.url + '">Lộ trình ' + esc(G.path.title) + '</a><span class="small muted">Học bài bản từng bước</span></li>' : '') + '</ul>' : '') +
        '<details class="gm-recap"><summary>Xem lại ' + run.log.length + ' quyết định của bạn</summary><ol>' + run.log.map(function (e) {
          return '<li><span class="xsmall muted">' + esc(G.unit) + ' ' + e.at + '</span> <strong>' + esc(e.title) + '</strong>' + (e.label ? ': ' + esc(e.label) : '') + ' ' + chips(e.fx) + '</li>';
        }).join('') + '</ol></details></div>';
      bindSound();
      if (PR) { var lbb = $('[data-gm-lb]', root); if (lbb) lbb.remove(); }
      else lbSubmitBox($('[data-gm-lb]', root), { game: G.slug, mode: run.mode === 'week' ? 'week' : 'free', level: run.level.id, score: score, title: title ? title.t.title : '' }, REC);
      if (all) { beep('win'); confetti(); } else beep(met ? 'good' : 'lose');
      $('[data-gm-again]', root).addEventListener('click', function () { if (opened.length) pickLv = opened[0].id; if (PR) practice = false; renderIntro(); focusTitle(); });
      var text = 'Mình vừa chơi "' + G.title + '"' + (run.role ? ' (vai ' + run.role.name + ')' : '') + ': ' + fmtN(score) + ' điểm' + (title ? ', danh hiệu “' + title.t.title + '”' : '') + ', đạt ' + met + '/' + G.goals.length + ' mục tiêu' +
        (s0.fmt === 'vnd' && s0.min != null ? ', cuối tháng còn ' + fmt(s0, run.v[s0.id]) : '') + '.';
      var dsb = $('[data-gm-dare-share]', root); if (dsb) dsb.addEventListener('click', function () { share(text + ' Dám chơi đúng kịch bản và vận may này mà hơn mình không?', dareLink(res)); });
      var ib = $('[data-gm-img]', root);
      ib.addEventListener('click', function () {
        ib.disabled = true;
        cardImage(res).then(function (blob) {
          ib.disabled = false;
          if (!blob) { toast('Trình duyệt chưa hỗ trợ tạo ảnh.'); return; }
          var file = window.File ? new File([blob], G.slug + '-ket-qua.png', { type: 'image/png' }) : null;
          if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
            navigator.share({ files: [file], text: text + ' ' + dareLink(res) }).catch(function () {});
            return;
          }
          var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = G.slug + '-ket-qua.png';
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
          toast('Đã lưu ảnh, đăng lên Facebook hoặc gửi Zalo kèm link thách bạn nhé.');
        }, function () { ib.disabled = false; toast('Chưa tạo được ảnh, thử lại nhé.'); });
      });
      focusTitle();
    }
    renderIntro();
  }

  // ---------- exam ----------
  var EX = json('exam-data');
  if (EX) initExam();
  function initExam() {
    var qs = $$('[data-exam-q]'), N = qs.length, cur = 0, ans = {}, flags = {}, timer = null, left = EX.minutes * 60, started = 0;
    var shell = $('[data-exam-shell]'), intro = $('[data-exam-intro]'), result = $('[data-exam-result]');
    function show(i) {
      cur = i;
      qs.forEach(function (q, k) { q.hidden = k !== i; });
      $$('[data-goto]').forEach(function (b, k) {
        b.classList.toggle('is-cur', k === i); b.classList.toggle('is-done', ans[k] != null); b.classList.toggle('is-flag', !!flags[k]);
        b.setAttribute('aria-current', k === i ? 'step' : 'false');
      });
      var f = $('[data-flag]'); f.setAttribute('aria-pressed', flags[i] ? 'true' : 'false'); f.textContent = flags[i] ? 'Bỏ đánh dấu' : 'Đánh dấu xem lại';
      $('[data-answered]').textContent = Object.keys(ans).length;
      $('[data-prev]').disabled = i === 0;
      $('[data-next]').textContent = i === N - 1 ? 'Về câu 1' : 'Câu tiếp';
    }
    qs.forEach(function (q, k) {
      $$('.exam-opt', q).forEach(function (b) {
        b.addEventListener('click', function () {
          $$('.exam-opt', q).forEach(function (x) { x.setAttribute('aria-checked', 'false'); });
          b.setAttribute('aria-checked', 'true'); ans[k] = +b.getAttribute('data-opt'); show(k);
        });
      });
    });
    $$('[data-goto]').forEach(function (b) { b.addEventListener('click', function () { show(+b.getAttribute('data-goto')); }); });
    $('[data-prev]').addEventListener('click', function () { if (cur > 0) show(cur - 1); });
    $('[data-next]').addEventListener('click', function () { show(cur < N - 1 ? cur + 1 : 0); });
    $('[data-flag]').addEventListener('click', function () { flags[cur] = !flags[cur]; show(cur); });
    function tick() {
      left--; var t = $('[data-timer]');
      t.textContent = Math.floor(left / 60) + ':' + pad(left % 60);
      t.classList.toggle('is-low', left < 120);
      if (left <= 0) submit(true);
    }
    $('[data-exam-start]').addEventListener('click', function () {
      intro.hidden = true; shell.hidden = false; started = Date.now(); timer = setInterval(tick, 1000); show(0); window.scrollTo(0, 0);
    });
    $('[data-submit]').addEventListener('click', function () {
      var miss = N - Object.keys(ans).length;
      if (miss > 0 && !confirm('Bạn còn ' + miss + ' câu chưa làm. Vẫn nộp bài?')) return;
      submit(false);
    });
    function submit(auto) {
      clearInterval(timer);
      var score = 0, byTopic = {};
      for (var k = 0; k < N; k++) {
        var tp = EX.topics[k]; byTopic[tp] = byTopic[tp] || [0, 0]; byTopic[tp][1]++;
        if (ans[k] === EX.answers[k]) { score++; byTopic[tp][0]++; }
      }
      var pct = Math.round(score / N * 100), pass = pct >= EX.pass, secs = Math.round((Date.now() - started) / 1000);
      if (pct === 100) { S.examPerfect[EX.module] = true; save(); setTimeout(award, 600); }
      shell.hidden = true; result.hidden = false; result.id = 'ket-qua'; window.scrollTo(0, 0);
      $('[data-result-title]').textContent = pass ? 'Chúc mừng, bạn đã đạt!' : (auto ? 'Hết giờ. Bạn chưa đạt lần này' : 'Bạn chưa đạt lần này');
      $('[data-r-score]').textContent = score + '/' + N;
      $('[data-r-pct]').textContent = pct + '%';
      $('[data-r-time]').textContent = Math.floor(secs / 60) + ':' + pad(secs % 60);
      $('[data-topics]').innerHTML = Object.keys(byTopic).map(function (t) {
        var v = byTopic[t];
        return '<li><div class="space-between small"><span>' + esc(t) + '</span><strong>' + v[0] + '/' + v[1] + '</strong></div><div class="bar"><span style="width:' + Math.round(v[0] / v[1] * 100) + '%"></span></div></li>';
      }).join('');
      $('[data-fail]').hidden = pass;
      if (pass && S.tier === 'ekyc') {
        var d = new Date(), date = pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear();
        var code = 'DSCA-' + EX.module.slice(0, 3).toUpperCase() + '-' + Math.random().toString(36).slice(2, 8).toUpperCase();
        S.certs[EX.module] = { date: date, code: code, pct: pct, name: S.name }; save();
        renderCert(S.certs[EX.module]);
      } else if (pass) {
        $('[data-cert-locked]').hidden = false;
      }
    }
    function renderCert(c) {
      $('[data-cert]').hidden = false; $('[data-cert-actions]').hidden = false;
      $('[data-cert-name]').textContent = (c.name || 'Nguyễn Văn A').toUpperCase();
      $('[data-cert-date]').textContent = c.date; $('[data-cert-code]').textContent = c.code; $('[data-cert-score]').textContent = c.pct + '%';
    }
    $('[data-retry]').addEventListener('click', function () { location.reload(); });
    $('[data-print]').addEventListener('click', function () { window.print(); });
    $('[data-copy-link]').addEventListener('click', function () {
      var url = location.href.split('#')[0];
      (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { toast('Đã sao chép liên kết.'); }, function () { toast(url); });
    });
    if (location.hash === '#ket-qua' && S.certs[EX.module] && S.tier === 'ekyc') {
      var c = S.certs[EX.module];
      intro.hidden = true; result.hidden = false;
      $('[data-result-title]').textContent = 'Chứng chỉ của bạn';
      $('[data-r-pct]').textContent = c.pct + '%'; $('[data-r-score]').textContent = Math.round(c.pct * N / 100) + '/' + N; $('[data-r-time]').textContent = '—';
      renderCert(c);
    }
  }

  // ---------- chuyển động chung cho mọi trang: các mục trong lưới/danh sách hiện dần khi cuộn tới ----------
  // (trang chủ dùng [data-reveal] theo khối; ở đây theo từng mục, mục nào vào màn hình cùng lúc thì hiện lần lượt)
  (function () {
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !('IntersectionObserver' in window)) return;
    var LISTS = '.path-grid, .topic-cards:not([data-reveal]), .module-grid, .gift-grid, .rstages, .lesson-list, .article-list, ' +
      '.trainer-grid, .intern-steps, .earn-list, .path-more, .shelf, .my-modules, .latest, .stage-items, .checks:not(.checks-sm), .two-col > .col-side';
    var items = [];
    $$(LISTS).forEach(function (list) {
      if (list.closest('[data-reveal]') || list.closest('.home-hero')) return;
      Array.prototype.forEach.call(list.children, function (el) {
        if (el.hidden || el.tagName === 'SCRIPT') return;
        el.setAttribute('data-reveal-item', '');
        items.push(el);
      });
    });
    $$('.path-intro, .rmap-head, .rmap-finish, .survey-banner, .kt-section-head, .gift-group .section-head, .gift-rules, .survey-shell, .survey-aside').forEach(function (el) {
      if (el.closest('[data-reveal]')) return;
      el.setAttribute('data-reveal-item', ''); items.push(el);
    });
    if (!items.length) return;
    document.documentElement.classList.add('motion');
    var io = new IntersectionObserver(function (entries) {
      var k = 0;
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.style.animationDelay = Math.min(k++, 6) * 80 + 'ms';
        en.target.classList.add('is-in');
        io.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    items.forEach(function (el) { io.observe(el); });
  })();
  // ---------- Huấn luyện: chuyển chế độ xem + xem thêm bài viết ----------
  (function () {
    var root = $('[data-kt-views]'); if (!root) return;
    var PAGE = 9;
    var btns = $$('[data-kt-view]', root), panels = $$('[data-kt-panel]', root);
    var items = $$('[data-kt-list] > li', root);
    var wrap = $('[data-kt-more-wrap]', root), more = $('[data-kt-more-btn]', root), status = $('[data-kt-more-status]', root);
    var shown = Math.min(PAGE, items.length);
    function paint() {
      items.forEach(function (li, i) { li.hidden = i >= shown; });
      if (!wrap) return;
      wrap.hidden = false;
      var left = items.length - shown;
      more.hidden = left <= 0;
      more.textContent = 'Xem thêm ' + Math.min(PAGE, left) + ' bài viết';
      status.textContent = 'Đang hiện ' + shown + '/' + items.length + ' bài viết';
    }
    function setView(v) {
      btns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-kt-view') === v)); });
      panels.forEach(function (p) { p.hidden = p.getAttribute('data-kt-panel') !== v; });
    }
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        var v = b.getAttribute('data-kt-view'); setView(v);
        history.replaceState(null, '', v === 'bai-viet' ? '#bai-viet' : location.pathname + location.search);
      });
    });
    if (more) more.addEventListener('click', function () {
      var first = items[shown];
      shown = Math.min(shown + PAGE, items.length); paint();
      if (first) { var a = $('a', first); if (a) a.focus({ preventScroll: true }); }
    });
    paint();
    setView(location.hash === '#bai-viet' ? 'bai-viet' : 'chu-de');
    window.addEventListener('hashchange', function () { if (location.hash === '#bai-viet') setView('bai-viet'); else if (location.hash) setView('chu-de'); });
  })();
  // Review-only direction chooser: does not change the live mascot identity.
  var directionOptions = json('mascot-options-data'), directionPreview = $('[data-direction-preview]');
  if (directionOptions && directionPreview) {
    $$('[data-direction-select]').forEach(function (button) {
      button.addEventListener('click', function () {
        var index = directionOptions.findIndex(function (option) { return option.id === button.getAttribute('data-direction-select'); });
        var option = directionOptions[index]; if (!option) return;
        var image = $('[data-direction-image]', directionPreview), path = BASE + '/img/mascot/' + option.file;
        image.src = path; image.alt = option.name + ': ' + option.shape;
        ['name', 'kicker', 'context', 'khi', 'dsoc', 'lesson'].forEach(function (key) { $('[data-direction-' + key + ']', directionPreview).textContent = option[key]; });
        $('[data-direction-download]', directionPreview).href = path;
        $('[data-direction-status]', directionPreview).textContent = 'Đang xem hướng ' + (index + 1) + '/4 · ' + option.name;
        $$('[data-direction-select]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === button)); });
        var title = $('[data-direction-name]', directionPreview); title.tabIndex = -1; title.focus({ preventScroll: true });
        directionPreview.scrollIntoView({ behavior: 'instant', block: 'start' });
      });
    });
  }

})();
