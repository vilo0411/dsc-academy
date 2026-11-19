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
    Object.keys(S.pending).forEach(function (id) { if (!S.badges[id]) { S.badges[id] = { date: S.pending[id] }; n++; } });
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
    BADGES.forEach(function (b) { if (groups.indexOf(b.group) < 0) groups.push(b.group); });
    root.innerHTML = groups.map(function (g) {
      return '<section class="shelf-group"><h3 class="shelf-title">' + esc(g) + '</h3><ul class="shelf">' +
        BADGES.filter(function (b) { return b.group === g; }).map(function (b) {
          var own = owned(b.id), pend = !own && S.pending[b.id], p = progressOf(b), secret = b.hidden && !own && !pend;
          var pct = Math.min(100, Math.round(p[0] / p[1] * 100));
          var status = own ? 'Đã nhận ' + own.date.split('-').reverse().join('/') : pend ? 'Đang chờ nhận · đăng nhập để lưu' : secret ? 'Tiếp tục học để khám phá' : Math.min(p[0], p[1]) + '/' + p[1];
          var inner = '<img class="badge-art' + (own || pend ? '' : ' is-locked') + (secret ? ' is-secret' : '') + '" src="' + b.img + '" alt="" width="96" height="96">' +
            '<span class="shelf-name">' + (secret ? 'Huy hiệu bí mật' : esc(b.name)) + (b.tier ? ' <span class="tag tag-outline tag-sm">' + esc(b.tier) + '</span>' : '') + '</span>' +
            '<span class="shelf-desc">' + (secret ? '???' : esc(b.desc)) + '</span>' +
            (own || secret ? '' : '<span class="bar bar-thin" aria-hidden="true"><span style="width:' + pct + '%"></span></span>') +
            '<span class="xsmall ' + (own ? 'strong' : 'muted') + '">' + status + '</span>';
          return '<li class="shelf-item' + (own ? ' is-owned' : '') + '">' + (own ? '<a href="' + b.url + '">' + inner + '</a>' : '<div>' + inner + '</div>') + '</li>';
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
        '<p class="sv-count">Lộ trình gợi ý cho bạn</p>' +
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
              fb.innerHTML = '<strong>Chính xác.</strong> ' + esc(Q.explains[qi] || '');
            } else {
              btn.classList.add('is-wrong'); qel.classList.remove('is-right'); delete right[qi];
              fb.innerHTML = '<strong>Chưa đúng, thử lại nhé.</strong>';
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
      cc.href = BASE + '/kien-thuc/';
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

  // ---------- Điểm DSC: số dư = điểm học + thưởng nhiệm vụ/điểm danh − điểm đã đổi quà ----------
  function fmtN(n) { return Number(n).toLocaleString('vi-VN'); }
  function earned() { return isMember() ? points() + (S.bonus || 0) : 0; }
  function balance() { return Math.max(0, earned() - (S.spent || 0)); }
  function refreshPoints() {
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
    else { chest.disabled = false; chest.textContent = isMember() ? 'Mở rương +' + MS.chest : 'Đăng nhập để nhận'; }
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
      status.textContent = ci.next ? 'Đã điểm danh ' + ci.next + ' ngày liền, bỏ một ngày là quay về ngày 1.' : 'Điểm danh mỗi ngày, ngày thứ 7 nhận +' + MS.checkin[6] + '.';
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
        if (d.claimed[id]) return;
        d.claimed[id] = true;
        addPoints(+li.getAttribute('data-ms-points'), 'Nhiệm vụ hoàn thành: +' + li.getAttribute('data-ms-points') + ' Điểm DSC');
        renderMissions();
      });
    });
    $('[data-chest-btn]', msRoot).addEventListener('click', function () {
      if (!isMember()) return goLogin();
      var d = daily(); if (d.chest) return;
      d.chest = true;
      addPoints(MS.chest, 'Mở rương chốt ngày: +' + MS.chest + ' Điểm DSC. Hẹn gặp lại ngày mai!');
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
  // ---------- Kiến thức: chuyển chế độ xem + xem thêm bài viết ----------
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
})();
