'use strict';

/* 잠금화면 달력 그리기 (안드로이드 앱 1.12.0~).
 * 예전에는 안드로이드 앱(LockCal.java)이 직접 그려서, 모양을 고칠 때마다 앱을 새로 깔아야 했어요.
 * 이제 웹 화면이 그려서 앱에 그림만 넘겨요 → 크기 · 모양을 고쳐도 웹처럼 알아서 바뀌어요.
 * LockCal.java 의 calBox · paintCal 을 그대로 옮겼어요 (안드로이드 앱은 웹 그림이 없을 때만 직접 그려요).
 */
const LockDraw = (() => {
  const WD = ['일', '월', '화', '수', '목', '금', '토'];
  const SUN_D = '#e8546b', SAT_D = '#4f78e0'; // 밝은 배경 위
  const SUN_L = '#ff9aa9', SAT_L = '#a9beff'; // 어두운 배경 위
  const INK_D = '#3a3340', INK_L = '#ffffff';
  const FONT = 'Dahyun, "Noto Sans KR", sans-serif';

  const num = (hex) => parseInt(String(hex).slice(1, 7), 16) || 0;
  const rgba = (hex, a = 1) => { const n = num(hex); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };
  const mix = (a, b, ka) => {
    const A = num(a), B = num(b), kb = 1 - ka;
    const ch = (s) => Math.round(((A >> s) & 255) * ka + ((B >> s) & 255) * kb);
    return `#${[16, 8, 0].map((s) => ch(s).toString(16).padStart(2, '0')).join('')}`;
  };
  const okHex = (c, d) => (/^#[0-9a-f]{6}$/i.test(c || '') ? c : d);

  // ---- 날짜: 1970-01-01 부터 센 날 수 ----
  const dayOf = (ymd) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(ymd || '');
    return m ? Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5) : NaN;
  };
  const ymdOf = (n) => new Date(n * 864e5).toISOString().slice(0, 10);
  const mod = (a, n) => ((a % n) + n) % n;
  const weekday = (n) => mod(n + 4, 7);

  /** 한 주(ws ~ ws+6)의 할 일 막대와 줄 번호 (CalLayout.week 와 같은 순서) */
  function week(ws, tasks, miss = () => false) {
    const we = ws + 6;
    const out = [];
    for (const t of tasks) {
      if (t.start > we || t.end < ws) continue;
      out.push({ t, s: Math.max(0, t.start - ws), e: Math.min(6, t.end - ws), contL: t.start < ws, contR: t.end > we, lane: 0 });
    }
    out.sort((a, b) => {
      let c = miss(b.t) - miss(a.t); // 놓친 일정이 그날 맨 윗줄
      if (c) return c;
      c = (b.e - b.s) - (a.e - a.s);
      if (c) return c;
      c = a.s - b.s;
      if (c) return c;
      if (a.t.done !== b.t.done) return a.t.done ? 1 : -1;
      const ah = a.t.hm || '99:99', bh = b.t.hm || '99:99';
      return ah < bh ? -1 : ah > bh ? 1 : 0;
    });
    const lanes = [];
    for (const b of out) {
      let l = 0;
      while (l < lanes.length && lanes[l].some((v, i) => v && i >= b.s && i <= b.e)) l++;
      if (l === lanes.length) lanes.push([false, false, false, false, false, false, false]);
      for (let c = b.s; c <= b.e; c++) lanes[l][c] = true;
      b.lane = l;
    }
    return out;
  }

  /** 할 일 [id, 제목, 시작, 끝, 완료, 색, 시각] → 그리기용 */
  function tasksOf(cal) {
    const out = [];
    for (const x of (cal && cal.t) || []) {
      const start = dayOf(x[2]);
      if (!Number.isFinite(start)) continue;
      const end = dayOf(x[3]);
      out.push({ title: String(x[1] || ''), start, end: Number.isFinite(end) && end >= start ? end : start, done: x[4] === 1, color: okHex(x[5], '#ff7d9c'), hm: x[6] || '' });
    }
    return out;
  }

  /** 달력 자리 (LockCal.calBox 와 같아요) */
  function calBox(cfg, w, h, pw, dens) {
    const top = h * 0.25;
    let bot = h * 0.865;
    if (pw < w) bot = Math.min(bot, (h + pw) / 2 - pw * 0.03);
    const margin = Math.max(12 * dens, pw * 0.05);
    const k = Math.max(50, Math.min(100, Number(cfg.area) || 100)) / 100;
    const cw = (pw - 2 * margin) * k;
    const ch = (bot - top) * k;
    const pos = Math.max(0, Math.min(100, Number(cfg.pos ?? 100)));
    const y = top + (bot - top - ch) * pos / 100;
    const x = (w - cw) / 2;
    return { l: x, t: y, w: cw, h: ch };
  }

  /** 달력 자리 배경의 평균 밝기 0 ~ 1 */
  function brightness(cv, box) {
    const s = document.createElement('canvas');
    s.width = 24; s.height = 24;
    const x = s.getContext('2d', { willReadFrequently: true });
    x.drawImage(cv, box.l, box.t, box.w, box.h, 0, 0, 24, 24);
    const d = x.getImageData(0, 0, 24, 24).data;
    let sum = 0;
    for (let i = 0; i < d.length; i += 4) sum += (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
    return sum / (d.length / 4);
  }

  /** 통통한 하트: 몸통 가운데 (cx, cy), 폭 s */
  function heart(x, cx, cy, s) {
    const k = s * 0.88, oy = cy + 0.05 * k;
    x.beginPath();
    x.moveTo(cx, oy + 0.40 * k);
    x.bezierCurveTo(cx - 0.10 * k, oy + 0.33 * k, cx - 0.50 * k, oy + 0.12 * k, cx - 0.50 * k, oy - 0.12 * k);
    x.bezierCurveTo(cx - 0.50 * k, oy - 0.31 * k, cx - 0.38 * k, oy - 0.42 * k, cx - 0.25 * k, oy - 0.42 * k);
    x.bezierCurveTo(cx - 0.12 * k, oy - 0.42 * k, cx - 0.03 * k, oy - 0.35 * k, cx, oy - 0.26 * k);
    x.bezierCurveTo(cx + 0.03 * k, oy - 0.35 * k, cx + 0.12 * k, oy - 0.42 * k, cx + 0.25 * k, oy - 0.42 * k);
    x.bezierCurveTo(cx + 0.38 * k, oy - 0.42 * k, cx + 0.50 * k, oy - 0.31 * k, cx + 0.50 * k, oy - 0.12 * k);
    x.bezierCurveTo(cx + 0.50 * k, oy + 0.12 * k, cx + 0.10 * k, oy + 0.33 * k, cx, oy + 0.40 * k);
    x.closePath();
  }

  /** 폭 room 안에 들어가게 뒤를 "…" 로 줄여요 */
  function fit(x, s, room) {
    if (x.measureText(s).width <= room) return s;
    let lo = 0, hi = s.length;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (x.measureText(`${s.slice(0, mid)}…`).width <= room) lo = mid; else hi = mid - 1;
    }
    return lo > 0 ? `${s.slice(0, lo)}…` : '';
  }

  // 안드로이드 그림자 반지름 r ≈ 캔버스 shadowBlur 1.15r
  const shadow = (x, blur, dy, color) => { x.shadowColor = color; x.shadowBlur = blur * 1.15; x.shadowOffsetX = 0; x.shadowOffsetY = dy; };
  const noShadow = (x) => { x.shadowColor = 'transparent'; x.shadowBlur = 0; x.shadowOffsetY = 0; };

  /** 달력을 그려요 (LockCal.paintCal 과 같아요) */
  function paintCal(x, data, cfg, box, dens, darkInk, todayN, photos) {
    const ink = darkInk ? INK_D : INK_L;
    const sunC = darkInk ? SUN_D : SUN_L;
    const satC = darkInk ? SAT_D : SAT_L;
    const halo = darkInk ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.6)';
    const ws = data.ws === 1 ? 1 : 0;
    const [ty, tm] = ymdOf(todayN).split('-').map(Number);
    const first = dayOf(`${ty}-${String(tm).padStart(2, '0')}-01`);
    const nextM = tm === 12 ? `${ty + 1}-01-01` : `${ty}-${String(tm + 1).padStart(2, '0')}-01`;
    const last = dayOf(nextM) - 1;
    const start = first - mod(weekday(first) - ws, 7);
    const rows = Math.floor((last - start) / 7) + 1;

    let u = box.w / 360;
    u = Math.max(dens * 0.75, Math.min(u, dens * 2.2));
    x.textBaseline = 'alphabetic';

    // 머리: 연도
    x.font = `bold ${24 * u}px ${FONT}`;
    x.fillStyle = ink;
    x.textAlign = 'left';
    shadow(x, 4 * u, 0.6 * u, halo);
    const headH = 40 * u;
    x.fillText(`${ty}년`, box.l + 6 * u, box.t + headH * 0.68);

    // 요일
    x.font = `${13 * u}px ${FONT}`;
    x.textAlign = 'center';
    shadow(x, 3 * u, 0.5 * u, halo);
    const cw = box.w / 7;
    const wdH = 24 * u;
    for (let i = 0; i < 7; i++) {
      const wd = (ws + i) % 7;
      x.fillStyle = wd === 0 ? sunC : wd === 6 ? satC : rgba(ink, 0.8);
      x.fillText(WD[wd], box.l + cw * (i + 0.5), box.t + headH + wdH * 0.66);
    }
    noShadow(x);

    const gx = box.l, gy = box.t + headH + wdH;
    const gw = box.w, gh = box.t + box.h - gy;
    const rh = gh / rows;

    // 선: 바깥은 둥글게, 안쪽은 가늘게
    x.strokeStyle = rgba(ink, darkInk ? 0.28 : 0.38);
    x.lineWidth = Math.max(1, 0.9 * u);
    x.beginPath();
    x.roundRect(gx, gy, gw, gh, 10 * u);
    x.stroke();
    x.beginPath();
    for (let r = 1; r < rows; r++) { x.moveTo(gx, gy + r * rh); x.lineTo(gx + gw, gy + r * rh); }
    for (let k = 1; k < 7; k++) { x.moveTo(gx + k * cw, gy); x.lineTo(gx + k * cw, gy + gh); }
    x.stroke();

    // 글씨 배율: 칸 높이의 1/80 까지만 → 칸이 커지면 할 일 줄이 늘어요
    const f = Math.max(0.7 * u, Math.min(1.15 * u, Math.min(cw / 46, rh / 80)));
    const numSize = 13.5 * f;
    const numBox = 20 * f;
    const top = 3 * f + numBox + 2 * f;
    const avail = rh - top - 2 * f;
    let barH = 14 * f;
    let laneH = barH + 2 * f;
    let maxLanes = Math.floor(avail / laneH);
    if (maxLanes < 4 && avail >= 4 * 12 * f) { maxLanes = 4; laneH = avail / 4; barH = laneH - 1.5 * f; }
    else if (maxLanes < 3 && avail >= 3 * 11.5 * f) { maxLanes = 3; laneH = avail / 3; barH = laneH - 1.5 * f; }
    else if (maxLanes < 1) { maxLanes = 1; barH = Math.max(9 * f, avail - 1); laneH = barH + 1; }
    const bk = Math.min(1, barH / (14 * f));

    const tasks = data.tasks;
    const miss = (t) => !!data.mx && !t.done && t.end < todayN;
    for (let r = 0; r < rows; r++) {
      const y0 = gy + r * rh;
      const ws0 = start + r * 7;
      x.save();
      x.beginPath();
      x.rect(gx, y0, gw, rh);
      x.clip();
      const bars = week(ws0, tasks, miss);
      const hidden = [0, 0, 0, 0, 0, 0, 0];
      for (const b of bars) if (b.lane >= maxLanes) for (let c = b.s; c <= b.e; c++) hidden[c]++;

      for (let k = 0; k < 7; k++) {
        const day = ws0 + k;
        const x0 = gx + k * cw;
        const out = day < first || day > last;
        const key = ymdOf(day);
        let hasPh = false;
        const pid = cfg.photo !== false ? data.ph[key] : null;
        const img = pid && photos[pid];
        if (img) {
          hasPh = true;
          const rx = x0 + 2.5 * f, ry = y0 + 2.5 * f, rw = cw - 5 * f, rhh = rh - 5 * f;
          const s = Math.max(rw / img.width, rhh / img.height);
          x.save();
          x.beginPath();
          x.roundRect(rx, ry, rw, rhh, 7 * f);
          x.clip();
          x.globalAlpha = out ? 90 / 255 : 200 / 255;
          x.drawImage(img, rx + rw / 2 - img.width * s / 2, ry + rhh / 2 - img.height * s / 2, img.width * s, img.height * s);
          x.restore();
        }
        const hol = data.hol[key];
        const wd = weekday(day);
        const col = wd === 0 || hol ? sunC : wd === 6 ? satC : ink;
        const label = String(Number(key.slice(8, 10)));
        const ncx = x0 + 5 * f + numBox / 2;
        const ncy = y0 + 3 * f + numBox / 2;
        x.textAlign = 'center';
        if (day === todayN) {
          const hs = numBox * 1.32;
          heart(x, ncx, ncy, hs);
          x.fillStyle = cfg.heart;
          x.strokeStyle = cfg.heart;
          x.lineWidth = hs * 0.12;
          x.lineJoin = 'round';
          shadow(x, 3 * u, 0.8 * u, 'rgba(0,0,0,0.25)');
          x.stroke(); // 둥근 테두리를 덧칠해서 끝을 동글동글하게 (그림자는 바깥 모양에만)
          noShadow(x);
          x.fill();
          x.font = `bold ${numSize}px ${FONT}`;
          x.fillStyle = mix(cfg.heart, '#2a2230', 0.3);
        } else {
          x.font = `${numSize}px ${FONT}`;
          if (hasPh) { x.fillStyle = out ? 'rgba(255,255,255,0.6)' : '#ffffff'; shadow(x, 4 * u, 0.6 * u, 'rgba(0,0,0,0.69)'); }
          else { x.fillStyle = out ? rgba(col, 0.4) : col; shadow(x, 3 * u, 0.6 * u, halo); }
        }
        x.fillText(label, ncx, ncy + numSize * 0.36);
        noShadow(x);
        // 다 못 보여준 할 일 수는 날짜 줄 오른쪽에
        let moreW = 0;
        if (hidden[k] > 0) {
          const mt = `+${hidden[k]}`;
          x.font = `${11 * f}px ${FONT}`;
          moreW = x.measureText(mt).width + 4 * f;
          x.textAlign = 'right';
          x.fillStyle = out ? rgba(ink, 0.4) : rgba(ink, 0.78);
          shadow(x, 3 * u, 0.5 * u, halo);
          x.fillText(mt, x0 + cw - 4 * f, ncy + 11 * f * 0.36);
          noShadow(x);
        }
        if (hol) {
          const hx = ncx + numBox / 2 + 3 * f;
          const room = x0 + cw - hx - 3 * f - moreW;
          if (room > 14 * f) {
            x.font = `${10.5 * f}px ${FONT}`;
            x.textAlign = 'left';
            x.fillStyle = out ? rgba(sunC, 0.45) : sunC;
            shadow(x, 3 * u, 0.5 * u, halo);
            x.fillText(fit(x, hol, room), hx, ncy + 10.5 * f * 0.36);
            noShadow(x);
          }
        }
      }

      // 할 일 막대: 목록 색으로, 끝낸 일은 체크 + 줄 긋기
      const fs = 10.5 * f * Math.max(0.85, bk);
      for (const b of bars) {
        if (b.lane >= maxLanes) continue;
        const outBar = ws0 + b.e < first || ws0 + b.s > last;
        const mx = miss(b.t);
        const op = outBar ? 0.45 : b.t.done || mx ? 0.62 : 1;
        const l = gx + b.s * cw + (b.contL ? 0 : 2 * f);
        const rr = gx + (b.e + 1) * cw - (b.contR ? 0 : 2 * f);
        const t = y0 + top + b.lane * laneH;
        const bg = darkInk ? mix(b.t.color, '#ffffff', 0.42) : mix(b.t.color, '#000000', 0.78);
        const rad = 3.5 * f;
        const lr = b.contL ? 1.5 * f : rad, rg = b.contR ? 1.5 * f : rad;
        x.fillStyle = rgba(bg, (darkInk ? 0.9 : 0.82) * op);
        x.beginPath();
        x.roundRect(l, t, rr - l, barH, [lr, rg, rg, lr]);
        x.fill();
        const txt = darkInk ? INK_D : '#ffffff';
        const bs = 8.5 * f * Math.max(0.85, bk);
        const bx = l + 3 * f;
        const by = t + (barH - bs) / 2;
        x.lineCap = 'round';
        x.lineJoin = 'round';
        if (b.t.done || mx) {
          x.fillStyle = darkInk ? rgba(mix(b.t.color, '#000000', 0.7), 0.9 * op) : rgba('#ffffff', 0.9 * op);
          x.beginPath();
          x.roundRect(bx, by, bs, bs, 2.2 * f);
          x.fill();
          x.strokeStyle = darkInk ? '#ffffff' : mix(b.t.color, '#000000', 0.7);
          x.lineWidth = 1.6 * f;
          x.beginPath();
          if (mx) {
            x.moveTo(bx + bs * 0.28, by + bs * 0.28);
            x.lineTo(bx + bs * 0.72, by + bs * 0.72);
            x.moveTo(bx + bs * 0.72, by + bs * 0.28);
            x.lineTo(bx + bs * 0.28, by + bs * 0.72);
          } else {
            x.moveTo(bx + bs * 0.24, by + bs * 0.52);
            x.lineTo(bx + bs * 0.43, by + bs * 0.70);
            x.lineTo(bx + bs * 0.77, by + bs * 0.32);
          }
          x.stroke();
        } else {
          x.strokeStyle = rgba(txt, 0.75 * op);
          x.lineWidth = 1.2 * f;
          x.beginPath();
          x.roundRect(bx + 0.6 * f, by + 0.6 * f, bs - 1.2 * f, bs - 1.2 * f, 2.2 * f);
          x.stroke();
        }
        const tx = bx + bs + 3 * f;
        const room = rr - tx - 2.5 * f;
        if (room > 4) {
          x.font = `${fs}px ${FONT}`;
          x.textAlign = 'left';
          x.fillStyle = rgba(txt, op);
          const s = fit(x, b.t.title, room);
          const ty2 = t + barH / 2 + fs * 0.36;
          x.fillText(s, tx, ty2);
          if (b.t.done && s) { // 줄 긋기
            const tw = x.measureText(s).width;
            x.fillRect(tx, ty2 - fs * 0.3, tw, Math.max(1, fs * 0.07));
          }
        }
      }
      x.restore();
    }
  }

  const loadImg = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });

  /**
   * 재료(안드로이드 앱이 준 배경 · 사진)로 그날 그림을 그려요 → canvas
   * a = { w, h, pw, dens, bgImg, photos: { id: Image } }, cal = 위젯용 달력 데이터, day = 'YYYY-MM-DD'
   */
  function render(a, cfg, cal, day) {
    const cv = document.createElement('canvas');
    cv.width = a.w;
    cv.height = a.h;
    const x = cv.getContext('2d');
    x.drawImage(a.bgImg, 0, 0, a.w, a.h); // 앱이 이미 그림 크기로 맞춰서 줘요
    const box = calBox(cfg, a.w, a.h, a.pw, a.dens);
    const ink = Number(cfg.ink) || 0;
    const darkInk = ink === 1 || (ink === 0 && brightness(cv, box) > 0.56);
    const layer = document.createElement('canvas');
    layer.width = a.w;
    layer.height = a.h;
    const data = { mx: cal.mx, ws: cal.ws, hol: cal.hol || {}, ph: cal.ph || {}, tasks: a.tasks || (a.tasks = tasksOf(cal)) };
    paintCal(layer.getContext('2d'), data, { ...cfg, heart: okHex(cfg.heart, '#ffb3c6') }, box, a.dens, darkInk, dayOf(day), a.photos || {});
    x.globalAlpha = Math.max(0.2, Math.min(1, Number(cfg.op) || 0.9));
    x.drawImage(layer, 0, 0);
    x.globalAlpha = 1;
    layer.width = layer.height = 0;
    return cv;
  }

  /** 그날부터 그 달에 보이는 칸(앞뒤 주 포함)의 날짜들 */
  function gridDays(day, ws) {
    const n = dayOf(day);
    const [y, m] = day.split('-').map(Number);
    const first = dayOf(`${y}-${String(m).padStart(2, '0')}-01`);
    const nextM = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`;
    const last = dayOf(nextM) - 1;
    const start = first - mod(weekday(first) - (ws === 1 ? 1 : 0), 7);
    const out = [];
    for (let d = start; d <= last + 6; d++) out.push(ymdOf(d));
    return Number.isFinite(n) ? out : [];
  }

  const addDays = (day, k) => ymdOf(dayOf(day) + k);

  // 그리기 코드가 바뀌면 (웹 업데이트) 달라지는 값 → 앱이 그려 둔 그림을 다시 그려요
  const ver = (() => {
    const s = [render, paintCal, calBox, week, tasksOf, heart, fit, brightness, shadow].map(String).join('\n');
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
  })();

  return { render, loadImg, gridDays, addDays, calBox, FONT, ver };
})();
