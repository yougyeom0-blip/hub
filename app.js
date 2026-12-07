/* ==========================================================================
   달빛랩 · DALBIT LAB — portal behaviour
   포털 이름·영문명은 아래 SITE만 바꾸면 전체에 반영됩니다.
   ========================================================================== */
(function () {
  'use strict';

  var SITE = {
    name: '달빛랩',
    en: 'DALBIT LAB',
    tagline: '쓸모 있는 도구들을 한곳에'
  };

  var KEY_THEME = 'dalbitlab.theme';
  var KEY_FAVS = 'dalbitlab.favs';
  var KEY_RECENT = 'dalbitlab.recent';
  var RECENT_MAX = 4;

  var root = document.documentElement;
  var $ = function (sel, scope) { return (scope || document).querySelector(sel); };
  var $$ = function (sel, scope) { return Array.prototype.slice.call((scope || document).querySelectorAll(sel)); };

  /* --- 작은 저장소 (사생활 보호: 서버 전송 없음) ------------------------- */
  function read(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }

  /* --- 사이트 이름 --------------------------------------------------------- */
  $$('[data-site-name]').forEach(function (el) { el.textContent = SITE.name; });
  $$('[data-site-en]').forEach(function (el) { el.textContent = SITE.en; });
  document.title = SITE.name + ' · ' + SITE.tagline;

  /* --- 테마 --------------------------------------------------------------- */
  var themeToggle = $('#themeToggle');
  var metaTheme = document.querySelector('meta[name="theme-color"]');
  var media = window.matchMedia('(prefers-color-scheme: dark)');

  function paintTheme(theme, announce) {
    root.dataset.theme = theme;
    if (metaTheme) metaTheme.setAttribute('content', theme === 'dark' ? '#090E1C' : '#F7F2EA');
    if (themeToggle) {
      themeToggle.setAttribute('aria-label', theme === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환');
      themeToggle.title = theme === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환';
    }
    if (announce) {
      try { localStorage.setItem(KEY_THEME, theme); } catch (e) {}
    }
  }
  paintTheme(root.dataset.theme === 'dark' ? 'dark' : 'light', false);

  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      var next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      paintTheme(next, true);
    });
  }
  media.addEventListener('change', function (e) {
    var saved = null;
    try { saved = localStorage.getItem(KEY_THEME); } catch (err) {}
    if (!saved) paintTheme(e.matches ? 'dark' : 'light', false);
  });

  /* --- 서비스 카드 -------------------------------------------------------- */
  var cards = $$('.card[data-id]').map(function (el) {
    return {
      el: el,
      id: el.dataset.id,
      name: el.dataset.name,
      tags: (el.dataset.tags || '').toLowerCase(),
      star: $('.star', el),
      href: $('.card-hit', el) ? $('.card-hit', el).getAttribute('href') : ''
    };
  });
  var cardById = {};
  cards.forEach(function (c) { cardById[c.id] = c; });
  var soonCard = $('.card-soon');

  var favs = read(KEY_FAVS, []);
  if (!Array.isArray(favs)) favs = [];
  favs = favs.filter(function (id) { return !!cardById[id]; });

  var recent = read(KEY_RECENT, []);
  if (!Array.isArray(recent)) recent = [];
  recent = recent.filter(function (r) { return r && cardById[r.id]; }).slice(0, RECENT_MAX);

  var state = { view: 'all', query: '' };

  var search = $('#search');
  var favFilter = $('#favFilter');
  var favCount = $('#favCount');
  var tabs = $$('.tab');
  var empty = $('#empty');
  var emptyText = $('#emptyText');
  var emptyReset = $('#emptyReset');

  function isFav(id) { return favs.indexOf(id) > -1; }

  function setFav(id, on) {
    var i = favs.indexOf(id);
    if (on && i < 0) favs.push(id);
    if (!on && i > -1) favs.splice(i, 1);
    write(KEY_FAVS, favs);
    syncFavUI();
  }

  function syncFavUI() {
    cards.forEach(function (c) {
      if (!c.star) return;
      var on = isFav(c.id);
      c.star.setAttribute('aria-pressed', on ? 'true' : 'false');
      c.star.setAttribute('aria-label', c.name + (on ? ' 즐겨찾기 해제' : ' 즐겨찾기'));
      c.star.title = on ? '즐겨찾기 해제' : '즐겨찾기';
      c.el.classList.toggle('is-fav', on);
    });
    if (favCount) {
      favCount.textContent = String(favs.length);
      favCount.hidden = favs.length === 0;
    }
    if (favFilter) favFilter.setAttribute('aria-pressed', state.view === 'fav' ? 'true' : 'false');
  }

  cards.forEach(function (c) {
    if (!c.star) return;
    c.star.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      var next = !isFav(c.id);
      setFav(c.id, next);
      if (next) {
        c.star.classList.remove('just');
        void c.star.offsetWidth;
        c.star.classList.add('just');
      }
      // 즐겨찾기 보기 중 마지막 항목을 해제하면 목록을 다시 그립니다.
      if (state.view === 'fav') apply();
    });
    if (c.href) {
      $('.card-hit', c.el).addEventListener('click', function () { visit(c.id); });
    }
  });

  /* --- 최근 방문 ---------------------------------------------------------- */
  var recentWrap = $('#recent');
  var recentList = $('#recentList');
  var recentClear = $('#recentClear');

  function visit(id) {
    recent = recent.filter(function (r) { return r.id !== id; });
    recent.unshift({ id: id, at: Date.now() });
    recent = recent.slice(0, RECENT_MAX);
    write(KEY_RECENT, recent);
    renderRecent();
    if (state.view === 'recent') apply();
  }

  function timeAgo(at) {
    var diff = Math.max(0, Date.now() - at);
    var min = Math.floor(diff / 60000);
    if (min < 1) return '방금 전';
    if (min < 60) return min + '분 전';
    var hour = Math.floor(min / 60);
    if (hour < 24) return hour + '시간 전';
    var day = Math.floor(hour / 24);
    if (day < 7) return day + '일 전';
    return new Date(at).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' });
  }

  function renderRecent() {
    if (!recentWrap || !recentList) return;
    recentList.textContent = '';
    if (!recent.length) {
      recentWrap.hidden = true;
      return;
    }
    recentWrap.hidden = false;
    recent.forEach(function (r) {
      var c = cardById[r.id];
      if (!c) return;
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.href = c.href;
      a.target = '_blank';
      a.rel = 'noopener';
      a.innerHTML = '<span></span><time></time>';
      a.firstChild.textContent = c.name;
      var t = a.querySelector('time');
      t.dateTime = new Date(r.at).toISOString();
      t.textContent = timeAgo(r.at);
      a.addEventListener('click', function () { visit(c.id); });
      li.appendChild(a);
      recentList.appendChild(li);
    });
  }

  if (recentClear) {
    recentClear.addEventListener('click', function () {
      recent = [];
      write(KEY_RECENT, recent);
      renderRecent();
      if (state.view === 'recent') apply();
      var btn = $('.tab[data-view="recent"]');
      if (state.view === 'recent' && btn) btn.click();
    });
  }

  /* --- 보기·검색 ---------------------------------------------------------- */
  function apply() {
    var q = state.query.trim().toLowerCase();
    var visible = 0;

    cards.forEach(function (c) {
      var okView =
        state.view === 'all' ||
        (state.view === 'fav' && isFav(c.id)) ||
        (state.view === 'recent' && recent.some(function (r) { return r.id === c.id; }));
      var hay = (c.name + ' ' + c.tags).toLowerCase();
      var okSearch = !q || hay.indexOf(q) > -1;
      var show = okView && okSearch;
      c.el.hidden = !show;
      if (show) visible++;
    });

    if (soonCard) soonCard.hidden = state.view !== 'all' || !!q;
    tabs.forEach(function (t) {
      var on = t.dataset.view === state.view;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    if (favFilter) favFilter.setAttribute('aria-pressed', state.view === 'fav' ? 'true' : 'false');
    syncFavUI();

    if (empty) {
      var noResult = visible === 0;
      empty.hidden = !noResult;
      if (noResult && emptyText) {
        if (q) emptyText.textContent = '“' + state.query.trim() + '”에 맞는 서비스가 없습니다.';
        else if (state.view === 'fav') emptyText.textContent = '아직 즐겨찾기한 서비스가 없습니다. 카드의 별을 눌러 보세요.';
        else if (state.view === 'recent') emptyText.textContent = '최근 방문한 서비스가 없습니다.';
        else emptyText.textContent = '표시할 서비스가 없습니다.';
      }
    }
    if (soonCard && !soonCard.hidden && empty) empty.hidden = true;
  }

  tabs.forEach(function (t) {
    t.addEventListener('click', function () {
      state.view = t.dataset.view;
      apply();
    });
  });

  if (favFilter) {
    favFilter.addEventListener('click', function () {
      state.view = state.view === 'fav' ? 'all' : 'fav';
      apply();
      if (state.view === 'fav' && window.innerWidth < 760) {
        var sec = $('#services');
        if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }

  if (search) {
    search.addEventListener('input', function () {
      state.query = search.value;
      if (state.query && state.view !== 'all') state.view = 'all';
      apply();
    });
    search.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        search.value = '';
        state.query = '';
        state.view = 'all';
        apply();
        search.blur();
      }
    });
  }

  if (emptyReset) {
    emptyReset.addEventListener('click', function () {
      state.view = 'all';
      state.query = '';
      if (search) search.value = '';
      apply();
      if (search) search.focus();
    });
  }

  document.addEventListener('keydown', function (e) {
    var tag = (e.target && e.target.tagName || '').toLowerCase();
    var typing = tag === 'input' || tag === 'textarea' || (e.target && e.target.isContentEditable);
    if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      if (search) search.focus();
    }
  });

  /* --- 마우스 따라오는 카드 빛 ------------------------------------------- */
  if (window.matchMedia('(hover: hover)').matches) {
    cards.forEach(function (c) {
      c.el.addEventListener('pointermove', function (e) {
        var r = c.el.getBoundingClientRect();
        c.el.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
        c.el.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
      });
    });
  }

  /* --- 스크롤 상태 -------------------------------------------------------- */
  var topbar = $('.topbar');
  function onScroll() {
    if (topbar) topbar.classList.toggle('is-scrolled', window.scrollY > 8);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* --- 부드러운 등장 ------------------------------------------------------ */
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduce && 'IntersectionObserver' in window) {
    var targets = $$('.sec-title, .card, .about-head, .principles li');
    targets.forEach(function (el, i) {
      el.classList.add('reveal');
      el.style.transitionDelay = Math.min(i * 45, 220) + 'ms';
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('in');
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    targets.forEach(function (el) { io.observe(el); });
  }

  /* --- 시작 --------------------------------------------------------------- */
  function tick() {
    // 최근 방문의 "n분 전" 표시를 주기적으로 갱신합니다.
    if (!document.hidden && recent.length) renderRecent();
  }
  setInterval(tick, 60000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) renderRecent(); });

  renderRecent();
  apply();
})();

/* --- 홈 화면에 추가(PWA) ---------------------------------------------------
   · 서비스 워커 등록: 첫 방문에서 앱 셸을 받아 두어, 다음부터는 오프라인에서도 열린다.
   · beforeinstallprompt: 크롬·삼성 인터넷 등이 설치를 허용할 때만 '앱 설치' 버튼을 살짝 보여 준다.
     (아이폰 사파리에는 이 이벤트가 없어 버튼 없이 '공유 → 홈 화면에 추가'를 쓴다.) */
(function () {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function (err) {
        console.warn('서비스 워커 등록에 실패했습니다:', err);
      });
    });
  }

  var btn = document.getElementById('installBtn');
  var deferred = null;
  var standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
    window.navigator.standalone === true;

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferred = e;
    if (btn && !standalone) btn.hidden = false;
  });

  if (btn) {
    btn.addEventListener('click', function () {
      if (!deferred) return;
      deferred.prompt();
      deferred.userChoice.then(function (choice) {
        if (choice && choice.outcome === 'accepted' && btn) btn.hidden = true;
        deferred = null;
      }).catch(function () {});
    });
  }

  window.addEventListener('appinstalled', function () {
    if (btn) btn.hidden = true;
    deferred = null;
  });
})();
