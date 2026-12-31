'use strict';

/* =========================================================================
 * 우산 · 날씨 알림 (폰 웹 앱)
 *  - 보내는 건 서버(weather-push)가 해요 → 앱이 꺼져 있어도 와요. 여기서는 켜고 끄기 · 지역 · 자세히 보기만.
 *  - 안드로이드 앱(APK 1.14.0~)은 앱이 스스로 8시에 깨어나 서버에 물어보고 알림을 띄워요 (WeatherAlarm.java)
 *  - 아이폰은 iOS 16.4 부터, 홈 화면에 추가한 앱에서만 알림을 받을 수 있어요 (사파리 · 크롬 탭에서는 안 돼요).
 *  - 알림에는 우산과 날씨만 짧게 나오고, 누르면 openDetail 이 시간별 날씨와 일정을 보여줘요.
 * ========================================================================= */
const MWeather = (() => {
  const IOS = /iP(hone|od|ad)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const st = { loaded: false, loading: false, notReady: false, key: '', prefs: null, on: false, busy: '', error: '', deny: false, restricted: false };
  const standalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const supported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

  // 안드로이드 앱(APK)의 알림 기능. 웹이거나 예전 앱이면 null
  function native() {
    const C = window.Capacitor;
    if (!C || !ANDROID_APP) return null;
    if (!((C.isPluginAvailable && C.isPluginAvailable('HaruWeather')) || (Array.isArray(C.PluginHeaders) && C.PluginHeaders.some((h) => h.name === 'HaruWeather')))) return null;
    return (method, opts = {}) => {
      const p = C.Plugins && C.Plugins.HaruWeather;
      return p && typeof p[method] === 'function' ? p[method](opts) : C.nativePromise('HaruWeather', method, opts);
    };
  }
  const serverUrl = () => `${Cloud.config().url.replace(/\/$/, '')}/functions/v1/weather-push`;

  async function call(action, extra = {}) {
    if (DEMO) return demoCall(action, extra);
    if (!Cloud.isActive()) throw new Error('인터넷에 연결되면 다시 해 주세요');
    const { data, error } = await Cloud.client().functions.invoke('weather-push', { body: { action, ...extra } });
    if (!error) return data;
    const status = error.context && error.context.status;
    let msg = '서버에 연결하지 못했어요';
    try { msg = (await error.context.json()).error || msg; } catch (_) { /* 무시 */ }
    const e = new Error(msg);
    e.notReady = status === 404 && !/동네|예보/.test(msg); // 함수를 아직 안 올렸어요
    throw e;
  }
  const take = (r) => { if (r && 'key' in r) { st.key = r.key || ''; st.prefs = r.prefs || null; } };
  const refresh = () => {
    const el = document.getElementById('mWeather');
    if (el) el.outerHTML = card();
    const b = document.getElementById('mWxBar');
    if (b) b.innerHTML = bar();
  };

  const within = (p, ms) => Promise.race([p, new Promise((_, no) => { setTimeout(() => no(new Error('앱을 완전히 닫았다가 다시 열어 주세요')), ms); })]);
  const registration = () => within(navigator.serviceWorker.ready, 8000);
  async function currentSub() {
    if (!supported()) return null;
    const reg = await navigator.serviceWorker.getRegistration();
    return reg ? reg.pushManager.getSubscription() : null;
  }
  const keyBytes = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

  async function load() {
    if (st.loading) return;
    st.loading = true;
    try {
      take(await call('status'));
      st.notReady = false;
      st.error = '';
      const n = native();
      if (n) {
        const s = await n('state');
        if (st.busy) { st.loading = false; return; } // 그 사이에 켜기 · 끄기를 눌렀으면 그쪽이 정해요
        st.on = !!(s.on && s.allowed);
        st.deny = !!(s.on && !s.allowed); // 켠 다음에 폰 설정에서 막았어요
        st.restricted = !!s.restricted;
      } else {
        const sub = DEMO ? st.on : await currentSub();
        st.on = !!sub && (DEMO || Notification.permission === 'granted');
      }
    } catch (e) { st.notReady = !!e.notReady; st.error = e.notReady ? '' : e.message; }
    st.loaded = true;
    st.loading = false;
    refresh();
  }

  async function busy(label, fn) {
    if (st.busy) return;
    st.busy = label;
    st.error = '';
    refresh();
    try { await fn(); } catch (e) { st.error = e.message || '다시 해 주세요'; }
    st.busy = '';
    refresh();
  }

  // 켜기: 허용 묻기(누른 바로 그때 물어야 아이폰이 보여줘요) → 이 기기 등록 → 지역
  function turnOnNative(n) {
    const asked = n('ask');
    return busy('켜는 중…', async () => {
      const s = await asked;
      st.deny = !s.allowed;
      if (!s.allowed) return;
      take(await call('device', { id: s.id }));
      st.restricted = !!(await n('set', { on: true, url: serverUrl() })).restricted;
      st.on = true;
      if (!st.prefs || !st.prefs.zone_name) await findZone();
    });
  }
  function turnOn() {
    const n = native();
    if (n) return turnOnNative(n);
    const asked = DEMO ? Promise.resolve('granted') : Notification.requestPermission();
    return busy('켜는 중…', async () => {
      if (await asked !== 'granted') throw new Error(IOS ? '아이폰 설정 → 알림 → HaruPlanner 에서 알림을 허용해 주세요' : '브라우저의 사이트 설정에서 알림을 허용해 주세요');
      if (!DEMO) {
        if (!st.key) throw new Error('서버 준비가 아직 안 됐어요');
        const reg = await registration();
        const key = keyBytes(st.key);
        let sub = await reg.pushManager.getSubscription();
        const old = sub && sub.options && sub.options.applicationServerKey;
        if (old && String(new Uint8Array(old)) !== String(key)) { await sub.unsubscribe(); sub = null; } // 서버 열쇠가 바뀌었어요
        if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
        take(await call('subscribe', { sub: sub.toJSON() }));
      }
      st.on = true;
      if (!st.prefs || !st.prefs.zone_name) await findZone();
    });
  }
  async function turnOff() {
    st.on = false;
    if (DEMO) return;
    const n = native();
    if (n) {
      const s = await n('state');
      if (!s.on) return;
      await call('unsubscribe', { id: s.id }).catch(() => {});
      await n('set', { on: false });
      return;
    }
    const sub = await currentSub();
    if (!sub) return;
    await call('unsubscribe', { endpoint: sub.endpoint }).catch(() => {}); // 못 지워도 아래에서 끊으면 서버가 다음에 정리해요
    await sub.unsubscribe();
  }

  const position = () => new Promise((ok, no) => {
    if (!navigator.geolocation) { no(new Error('이 기기에서는 위치를 알 수 없어요')); return; }
    navigator.geolocation.getCurrentPosition(ok, (e) => no(new Error(e.code === 1 ? '위치를 허용해야 동네를 찾을 수 있어요' + (IOS ? ' (아이폰 설정 → 개인정보 보호 및 보안 → 위치 서비스)' : ANDROID_APP ? ' (폰 설정 → 앱 → HaruPlanner → 권한 → 위치)' : '') : '위치를 찾지 못했어요. 잠시 뒤 다시 해 주세요')), { timeout: 15000, maximumAge: 10 * 60 * 1000 });
  });
  async function findZone() {
    const c = DEMO ? { latitude: 0, longitude: 0 } : (await position()).coords;
    take(await call('locate', { lat: Math.round(c.latitude * 100) / 100, lon: Math.round(c.longitude * 100) / 100 })); // 약 1km 로 뭉뚱그려 보내요
  }

  // ---------- 설정 카드 ----------
  function card() {
    const p = st.prefs || {};
    let b;
    if (ANDROID_APP && !native()) { // 1.14.0 전의 앱
      b = `<p class="m-muted">새 앱(1.14.0)부터 우산 알림을 받을 수 있어요.</p>${apkInfo && apkNewer() ? `<button class="m-btn primary" data-a="apk-update">앱 업데이트하기</button>` : ''}`;
    } else if (!DEMO && IOS && !standalone()) {
      b = `<p class="m-muted">아이폰은 <b>홈 화면에 추가한 앱</b>에서만 알림을 받을 수 있어요.</p>
        <ol class="m-wx-steps"><li>공유 버튼 ${icon('share', 'mini')} 누르기 <span>(안 보이면 ⋯ 안에, 크롬은 주소창 오른쪽)</span></li><li><b>홈 화면에 추가</b> 누르기 <span>("웹 앱으로 열기"가 보이면 켠 채로)</span></li><li>홈 화면의 HaruPlanner 를 열고 로그인하기</li><li>오늘 화면 맨 위의 <b>켜기</b> 누르고 알림 · 위치 허용하기</li></ol>`;
    } else if (!DEMO && !native() && !supported()) {
      b = `<p class="m-muted">${IOS ? '아이폰을 iOS 16.4 이상으로 업데이트하면 알림을 받을 수 있어요.' : '이 브라우저는 알림을 받을 수 없어요.'}</p>`;
    } else {
      if (!st.loaded && !st.loading) setTimeout(load, 0);
      if (!st.loaded) b = '<p class="m-muted">확인하는 중…</p>';
      else if (st.notReady) b = '<p class="m-muted">서버 준비가 아직 안 됐어요.</p>';
      else if (!st.on) {
        b = `<p class="m-muted">우산을 챙겨야 하는지 기상청 예보로 알려드려요. 앱이 꺼져 있어도 와요.</p>
          <button class="m-btn primary" data-a="wx-on" ${st.busy ? 'disabled' : ''}>${icon('bell')}${st.busy || '우산 알림 켜기'}</button>`;
        if (st.deny) b += '<p class="m-err">폰 설정에서 HaruPlanner 알림이 꺼져 있어요.</p><button class="m-btn" data-a="wx-settings">알림 설정 열기</button>';
      } else {
        const sw = (k, label) => `<div class="m-set"><span>${label}</span><div class="m-seg"><button class="${p[k] !== false ? 'on' : ''}" data-a="wx-pref" data-k="${k}" data-v="1">켜기</button><button class="${p[k] === false ? 'on' : ''}" data-a="wx-pref" data-k="${k}" data-v="0">끄기</button></div></div>`;
        b = `${sw('morning', '매일 아침 8시')}${sw('evening', '일정 전날 저녁 8시')}
          <div class="m-set"><span class="m-wx-zone">${p.zone_name ? esc(p.zone_name) : '지역이 아직 없어요'}</span><button class="m-btn m-btn-sm ${p.zone_name ? '' : 'primary'}" data-a="wx-zone" ${st.busy ? 'disabled' : ''}>내 위치로 맞추기</button></div>
          <div class="m-row2"><button class="m-btn" data-a="wx-detail" ${p.zone_name ? '' : 'disabled'}>날씨 보기</button><button class="m-btn" data-a="wx-test" ${p.zone_name && !st.busy ? '' : 'disabled'}>시험 알림</button><button class="m-btn" data-a="wx-off" ${st.busy ? 'disabled' : ''}>모두 끄기</button></div>
          ${st.busy ? `<p class="m-muted">${esc(st.busy)}</p>` : ''}`;
        if (st.restricted) b += '<p class="m-err">폰이 이 앱의 배터리 사용을 제한하고 있어서 알림이 오지 않을 수 있어요. 배터리에서 "제한 없음"을 골라 주세요.</p><button class="m-btn" data-a="wx-battery">앱 설정 열기</button>';
      }
      if (st.error) b += `<p class="m-err">${esc(st.error)}</p>`;
    }
    return `<div id="mWeather" class="m-card m-pad m-cal m-wx"><b class="m-clog-h">우산 · 날씨 알림</b>${b}</div>`;
  }

  // ---------- 오늘 화면 맨 위 안내 (아이폰) ----------
  // 켜는 곳이 설정 안에만 있어서 홈 화면 앱이 필요한 것도, 켜야 하는 것도 모르고 지나갔어요
  const HINT = 'haru-wx-hint-closed';
  const hintClosed = () => { try { return localStorage.getItem(HINT) === '1'; } catch (_) { return false; } };
  const closeHint = () => { try { localStorage.setItem(HINT, '1'); } catch (_) { /* 무시 */ } };
  function bar() {
    if (DEMO || !IOS) return '';
    const row = (title, sub, act, label, x = true) => `<div class="m-apk"><span><b>${title}</b><small>${sub}</small></span><button class="m-apk-get" data-a="${act}" ${st.busy ? 'disabled' : ''}>${label}</button>${x ? `<button class="m-apk-x" data-a="wx-bar-close" aria-label="닫기">${icon('x')}</button>` : ''}</div>`;
    if (!standalone()) return hintClosed() ? '' : row('우산 알림을 받을 수 있어요', '아이폰은 홈 화면에 앱으로 추가해야 알림이 와요', 'wx-bar-go', '방법 보기');
    if (!supported() || !st.loaded || st.notReady) return '';
    if (st.on) return st.prefs && !st.prefs.zone_name ? row('우산 알림에 지역이 필요해요', '지역을 정해야 알림이 와요', 'wx-bar-go', '정하기', false) : '';
    return hintClosed() ? '' : row('우산 알림이 꺼져 있어요', '켜면 매일 아침 8시에 우산이 필요한지 알려드려요', 'wx-bar-on', '켜기');
  }
  function goCard() {
    state.tab = 'settings';
    render();
    setTimeout(() => { const c = document.getElementById('mWeather'); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 100);
  }

  // ---------- 자세히 (알림을 눌렀을 때) ----------
  let open = null; // { sh, date, data, error }
  const hourLabel = (h) => (h === 24 ? '밤 12시' : `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}시`);
  const glyph = (h) => (h.pty === 3 ? '❄️' : h.pty === 2 ? '🌨️' : h.pty ? '🌧️' : /맑/.test(h.sky) ? (h.hour > 6 && h.hour < 19 ? '☀️' : '🌙') : /구름/.test(h.sky) ? '⛅' : '☁️');
  function detailHTML() {
    const d = open.data;
    if (open.error) return `<div class="m-wx-d"><h3>날씨를 불러오지 못했어요</h3><p class="m-muted">${esc(open.error)}</p><button class="m-btn primary" data-a="wx-retry">다시 시도</button></div>`;
    if (!d) return '<div class="m-wx-d"><p class="m-muted">기상청 예보를 받는 중…</p></div>';
    const day = d.today ? '오늘' : d.date === addDays(todayStr(), 1) ? '내일' : dateLabel(d.date);
    const tasks = tasksOn(d.date).filter((t) => !t.done);
    return `<div class="m-wx-d">
      <p class="m-wx-day">${esc(day)} · ${esc(d.area)}</p>
      <h3>${d.umbrella ? '☂️ 우산 챙기세요' : '☀️ 우산 안 챙겨도 돼요'}</h3>
      <p class="m-wx-sum">${d.kind ? `<b>${esc(d.kind)}</b> ${esc(d.when)}` : esc(d.sky)} · ${d.min}~${d.max}℃ · 강수확률 최고 ${d.maxPop}%</p>
      <div class="m-wx-hours">${d.hours.map((h) => `<div class="${h.pty ? 'wet' : ''}"><span>${hourLabel(h.hour)}</span><i role="img" aria-label="${esc(h.sky)}">${glyph(h)}</i><b>${h.temp}°</b><em>${h.pop}%</em></div>`).join('')}</div>
      <p class="m-wx-h">${esc(day)} 일정</p>
      ${tasks.length ? `<div class="m-sec-b">${tasks.map((t) => taskRow(t, { hideDate: true })).join('')}</div>` : '<p class="m-muted">일정이 없어요</p>'}
      <p class="m-foot">기상청 동네예보 · ${Number(d.tm.slice(4, 6))}월 ${Number(d.tm.slice(6, 8))}일 ${Number(d.tm.slice(8, 10))}시 발표</p>
    </div>`;
  }
  function paint() { if (open && sheets.includes(open.sh)) rerenderSheet(open.sh, detailHTML()); }
  async function fetchDetail() {
    const me = open;
    me.data = null;
    me.error = '';
    paint();
    try { me.data = await call('forecast', { date: me.date }); } catch (e) { me.error = e.message; }
    if (open === me) paint();
  }
  function openDetail(date) {
    if (open && sheets.includes(open.sh)) { open.date = date; fetchDetail(); return; }
    open = { date, data: null, error: '' };
    const me = open;
    me.sh = openSheet(detailHTML(), { cls: 'wx', onClose: () => { if (open === me) open = null; } });
    fetchDetail();
  }

  // ---------- 시작 ----------
  // 알림을 눌러서 열었는지: 주소(?weather=날짜) 또는 서비스 워커가 적어 둔 쪽지(10분 안의 것만)
  function fromUrl() {
    const q = new URLSearchParams(location.search);
    const d = q.get('weather');
    if (!d) return null;
    q.delete('weather');
    const rest = q.toString();
    history.replaceState(null, '', location.pathname + (rest ? `?${rest}` : ''));
    return d;
  }
  async function fromNote() {
    if (!('caches' in window)) return null;
    try {
      const c = await caches.open('haru-wx');
      const r = await c.match('./wx-pending');
      if (!r) return null;
      await c.delete('./wx-pending');
      const { date, at } = await r.json();
      return Date.now() - at < 10 * 60 * 1000 ? date || 'today' : null;
    } catch (_) { return null; }
  }
  async function openTapped() {
    if (!state.data) return; // 아직 여는 중이면 start 가 읽어요
    const url = fromUrl();
    const d = (await fromNote()) || url;
    if (d) openDetail(/^\d{4}-\d{2}-\d{2}$/.test(d) ? d : todayStr());
  }
  // 로그인하고 일정을 받은 다음: 알림으로 열었으면 자세히 보여주고, 켜 둔 기기는 주소를 새로 알려요 (폰이 가끔 바꿔요)
  async function start() {
    openTapped();
    const n = native();
    if (n) {
      try { const s = await n('state'); if (s.on) { take(await call('device', { id: s.id })); await n('set', { on: true, url: serverUrl() }); } } catch (_) { /* 다음에 다시 */ }
      return;
    }
    if (DEMO || !supported()) return;
    if (Notification.permission === 'granted') try { const sub = await currentSub(); if (sub) take(await call('subscribe', { sub: sub.toJSON() })); } catch (_) { /* 다음에 다시 */ }
    if (IOS && standalone() && !st.busy) load(); // 꺼져 있으면 오늘 화면에 알려줘요
  }
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', (e) => { if (e.data && e.data.type === 'weather') openTapped(); }); // 앱이 켜져 있을 때 알림을 눌렀어요
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { setTimeout(openTapped, 300); if (native() && st.loaded && !st.busy) load(); } }); // 폰 설정에서 허용하고 돌아왔을 때도 다시 봐요

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-a^="wx-"]');
    if (!el) return;
    switch (el.dataset.a) {
      case 'wx-on': turnOn(); break;
      case 'wx-off': closeHint(); busy('끄는 중…', turnOff); break; // 일부러 껐으면 오늘 화면에서 다시 묻지 않아요
      case 'wx-bar-on': turnOn(); goCard(); break; // 허용 창은 누른 바로 그때 물어야 떠요
      case 'wx-bar-go': goCard(); break;
      case 'wx-bar-close': closeHint(); refresh(); break;
      case 'wx-zone': busy('위치를 찾는 중…', async () => { await findZone(); toast(`${st.prefs.zone_name} 날씨로 알려드릴게요`); }); break;
      case 'wx-pref': busy('저장하는 중…', async () => take(await call('prefs', { [el.dataset.k]: el.dataset.v === '1' }))); break;
      case 'wx-settings': native()('settings'); break;
      case 'wx-battery': native()('settings', { battery: true }); break;
      case 'wx-test': busy('보내는 중…', async () => { const n = native(); if (n) { await n('test'); toast('시험 알림을 보냈어요'); return; } const r = await call('test'); if (!r.sent) throw new Error('알림을 보내지 못했어요. 끄기를 누르고 다시 켜 주세요'); toast('시험 알림을 보냈어요'); }); break;
      case 'wx-detail': openDetail(todayStr()); break;
      case 'wx-retry': fetchDetail(); break;
      default: break;
    }
  });

  // ---------- 미리보기(?demo) 예시 ----------
  function demoCall(action, x) {
    const p = st.prefs || { zone_name: null, morning: true, evening: true };
    if (action === 'locate') return { key: 'demo', prefs: { ...p, zone_name: '서울특별시 중구 명동' } };
    if (action === 'prefs') return { key: 'demo', prefs: { ...p, ...x } };
    if (action === 'test') return { sent: 1 };
    if (action === 'forecast') {
      const hours = Array.from({ length: 16 }, (_, i) => { const h = i + 9; const wet = h >= 16 && h <= 19; return { hour: h, temp: 3 - Math.abs(h - 15), pty: wet ? 2 : 0, pop: wet ? 60 : 20, sky: wet ? '비/눈' : h < 13 ? '맑음' : '흐림' }; });
      return { date: todayStr(), today: true, umbrella: true, kind: '비/눈', when: '16~19시', maxPop: 60, min: -6, max: 3, sky: '흐림', hours, tm: `${todayStr().replace(/-/g, '')}0500`, area: '서울특별시 중구 명동' };
    }
    return { key: 'demo', prefs: st.prefs };
  }

  return { card, bar, start, off: turnOff, open: openDetail };
})();
