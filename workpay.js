'use strict';

/* =========================================================================
 * 근무 캘린더 · 예상 월급 계산 (PC · 맥 · 폰이 같이 써요, 화면 코드는 없어요)
 *  - 근무지(jobs): { id, name, color, wage, weekly, fivePlus, deduct: 'none'|'tax33'|'ins', ins: { pension, health, employ },
 *                     payDay: 0(안 정함) | 1~30 | 31(말일), payTerm: 'prev' | 'cut' | 'this' }
 *  - 근무(shifts): { id, jobId, date 'YYYY-MM-DD', start 'HH:MM', end 'HH:MM', breakMin, memo }
 * 해마다 바뀌는 숫자는 YEARS 에 한 줄씩 추가하면 돼요 (일한 날의 연도로 계산해요)
 *  - 시급이 어느 해의 최저시급과 같으면, 다음 해에 일한 날은 그 해의 최저시급으로 계산해요 (minWage 참고)
 *  - 공제율은 일한 기간의 가운데 날이 있는 해의 것을 써요 (12월에 일하고 1월에 받으면 12월 기준)
 *  - 주휴수당: 한 주(7일)에 15시간 이상 일하면 (주 근무시간 ÷ 40) × 8시간 × 시급 (40시간 넘으면 8시간)
 *    → 그 주가 끝나는 날이 있는 달에 넣어요
 *  - 월급날(payDay)을 정하면 그날 받을 돈을 계산해요. 어떤 날들 일한 돈인지는 payTerm:
 *    prev = 지난달 1일~말일 · cut = 지난달 월급날~이번 달 월급날 전날 · this = 이번 달 1일~말일
 *  - 5인 이상 사업장: 밤 10시~아침 6시는 50% 더 (야간), 하루 8시간 · 주 40시간 넘는 시간도 50% 더 (연장)
 *  - 3.3%: 소득세 3% + 지방소득세 (소득세의 10%)
 *  - 4대보험은 근로자 부담분만: 국민연금 · 건강보험 · 장기요양 (건강보험료의 몇 %) · 고용보험 (실업급여)
 *    (근로소득세는 넣지 않았어요: 간이세액표라 월급 · 가족 수마다 달라요)
 * ========================================================================= */
const WorkPay = (() => {
  const RATES = {
    weeklyMinHours: 15,
    incomeTax: 0.03, // 3.3% 중 소득세
    localTax: 0.1, // 소득세의 10% (지방소득세)
  };
  const YEARS = [
    { year: 2026, minWage: 10320, pension: 0.0475, health: 0.03595, care: 0.1314, employ: 0.009 },
    // 최저임금 고시 제2026-60호 · 국민연금법 부칙(10%) · 건강보험 7.19% 동결 · 장기요양 13.90% · 고용보험 실업급여 2.0% (2026-12-29 국무회의)
    { year: 2027, minWage: 10700, pension: 0.05, health: 0.03595, care: 0.139, employ: 0.01 },
  ];
  // 그 해의 기준 (표에 없는 해는 가장 가까운 해). d = 'YYYY…' 또는 연도
  const rates = (d) => { const y = Number(String(d).slice(0, 4)); return [...YEARS].reverse().find((r) => r.year <= y) || YEARS[0]; };
  // 그날 일한 시급: 지난 최저시급으로 적어 둔 근무지는 새해부터 오른 최저시급으로
  const wageOn = (job, d) => {
    const w = Math.max(0, Number(job.wage) || 0);
    const r = rates(d);
    return YEARS.some((x) => x.year < r.year && x.minWage === w) ? r.minWage : w;
  };
  const DAY = 1440;
  // 밤 10시~아침 6시 (자정을 넘는 근무도 계산하려고 이틀 치 구간)
  const NIGHT = [[0, 360], [1320, 1800], [2760, 3240]];

  const toMin = (s) => {
    const m = /^(\d{1,2}):(\d{2})$/.exec(String(s || ''));
    if (!m) return null;
    const h = Number(m[1]);
    const mm = Number(m[2]);
    return h > 24 || mm > 59 ? null : h * 60 + mm;
  };
  const floor10 = (x) => Math.floor((x + 1e-6) / 10) * 10; // 보험료 · 세금은 10원 아래를 버려요
  const won = (x) => Math.round(x);

  // 'YYYY-MM-DD' ↔ 날짜 번호 (UTC 로 계산해서 시간대와 상관없어요)
  const dayNum = (s) => { const [y, m, d] = String(s).split('-').map(Number); return Math.floor(Date.UTC(y, m - 1, d) / 86400000); };
  const numDay = (n) => { const d = new Date(n * 86400000); return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`; };
  const weekday = (n) => new Date(n * 86400000).getUTCDay();

  function normalizeJob(j) {
    const ins = (j && j.ins) || {};
    return {
      id: j.id,
      name: String(j.name || '근무지'),
      color: j.color || '#7fb8ff',
      wage: Math.max(0, Number(j.wage) || 0),
      weekly: j.weekly !== false,
      fivePlus: !!j.fivePlus,
      deduct: ['none', 'tax33', 'ins'].includes(j.deduct) ? j.deduct : 'none',
      ins: { pension: ins.pension !== false, health: ins.health !== false, employ: ins.employ !== false },
      payDay: Math.min(31, Math.max(0, Math.round(Number(j.payDay) || 0))),
      payTerm: ['prev', 'cut', 'this'].includes(j.payTerm) ? j.payTerm : 'prev',
    };
  }

  // ---------- 월급날 ----------
  const moveYm = (ym, n) => { const [y, m] = ym.split('-').map(Number); return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7); };
  // 그 달의 d일 (없는 날이면 말일: 31일 → 2월 28일)
  const dayIn = (ym, d) => { const [y, m] = ym.split('-').map(Number); return `${ym}-${String(Math.min(d, new Date(Date.UTC(y, m, 0)).getUTCDate())).padStart(2, '0')}`; };
  // ym 달에 (시작해서) 일한 돈: 어느 날부터 어느 날까지인지 · 언제 받는지
  function period(job, ym) {
    const whole = { from: `${ym}-01`, to: dayIn(ym, 31) };
    if (!job.payDay) return { ...whole, pay: null };
    if (job.payTerm === 'this') return { ...whole, pay: dayIn(ym, job.payDay) };
    const pay = dayIn(moveYm(ym, 1), job.payDay);
    if (job.payTerm === 'cut') return { from: dayIn(ym, job.payDay), to: numDay(dayNum(pay) - 1), pay };
    return { ...whole, pay };
  }

  // 한 번의 근무: 몇 분 일했는지 (쉬는 시간 뺀 것), 그중 밤 10시~아침 6시가 몇 분인지
  function span(sh) {
    const s = toMin(sh && sh.start);
    let e = toMin(sh && sh.end);
    if (s === null || e === null) return null;
    if (e <= s) e += DAY; // 자정을 넘겨요 (예: 22:00~02:00)
    const raw = e - s;
    const brk = Math.min(raw, Math.max(0, Math.round(Number(sh.breakMin) || 0)));
    const paid = raw - brk;
    let night = 0;
    for (const [a, b] of NIGHT) night += Math.max(0, Math.min(e, b) - Math.max(s, a));
    return { start: s, end: e, raw, brk, paid, night: Math.min(night, paid) };
  }

  function deductions(job, gross, R) {
    const d = {};
    if (job.deduct === 'tax33') {
      d.incomeTax = floor10(gross * RATES.incomeTax);
      d.localTax = floor10(d.incomeTax * RATES.localTax);
    } else if (job.deduct === 'ins') {
      if (job.ins.pension) d.pension = floor10(gross * R.pension);
      if (job.ins.health) { d.health = floor10(gross * R.health); d.care = floor10(d.health * R.care); }
      if (job.ins.employ) d.employ = floor10(gross * R.employ);
    }
    return d;
  }

  // ym = 'YYYY-MM', weekStart = 0(일) | 1(월)
  // byPay: 월급날을 정한 근무지는 ym 달의 월급날에 "받는" 돈으로 (예: 1월 5일에 받는 12월 근무). 안 정했으면 ym 달에 일한 돈
  function month(jobsIn, shiftsIn, ym, { weekStart = 1, byPay = false } = {}) {
    const wkStart = (n) => n - ((weekday(n) - weekStart + 7) % 7);
    const jobs = (jobsIn || []).map(normalizeJob);
    const out = [];
    const workDays = new Set();
    for (const job of jobs) {
      const pd = period(job, byPay && job.payDay && job.payTerm !== 'this' ? moveYm(ym, -1) : ym);
      const first = dayNum(pd.from);
      const last = dayNum(pd.to);
      // 이 기간에 걸친 주들: 첫 주 시작 ~ 마지막 주 끝
      const from = wkStart(first);
      const to = wkStart(last) + 6;
      const mine = (shiftsIn || []).filter((x) => x.jobId === job.id && x.date && dayNum(x.date) >= from && dayNum(x.date) <= to)
        .map((x) => ({ sh: x, n: dayNum(x.date), sp: span(x) })).filter((x) => x.sp);
      const r = { job, from: pd.from, to: pd.to, pay: pd.pay, days: 0, shifts: 0, paidMin: 0, nightMin: 0, otMin: 0, base: 0, weekly: 0, night: 0, overtime: 0, weeks: [], wages: [], year: rates(numDay(Math.floor((first + last) / 2))).year };
      const by = new Map(); // 시급마다 몇 분인지 (새해가 끼면 시급이 둘일 수 있어요)
      const at = (n) => { const w = wageOn(job, numDay(n)); if (!by.has(w)) by.set(w, { paid: 0, night: 0, ot: 0 }); return by.get(w); };
      const inMonth = (n) => n >= first && n <= last;
      // 하루 단위: 기본급 · 야간 · 하루 8시간 넘는 연장
      const byDay = new Map();
      for (const x of mine) {
        if (!byDay.has(x.n)) byDay.set(x.n, []);
        byDay.get(x.n).push(x);
      }
      const dayOt = new Map();
      for (const [n, list] of [...byDay].sort((a, b) => a[0] - b[0])) {
        const paid = list.reduce((a, x) => a + x.sp.paid, 0);
        const ot = job.fivePlus ? Math.max(0, paid - 480) : 0;
        dayOt.set(n, ot);
        if (!inMonth(n)) continue;
        r.days += 1;
        workDays.add(n);
        r.shifts += list.length;
        r.paidMin += paid;
        const night = list.reduce((a, x) => a + x.sp.night, 0);
        at(n).paid += paid;
        if (job.fivePlus) { r.nightMin += night; r.otMin += ot; at(n).night += night; at(n).ot += ot; }
      }
      // 주 단위: 주휴수당 · 주 40시간 넘는 연장 (그 주가 끝나는 날이 이 달이면 이 달에 넣어요)
      for (let w = from; w <= to; w += 7) {
        const we = w + 6;
        let paid = 0;
        let ot = 0;
        for (const x of mine) if (x.n >= w && x.n <= we) paid += x.sp.paid;
        for (const [n, v] of dayOt) if (n >= w && n <= we) ot += v;
        const weekOt = job.fivePlus ? Math.max(0, paid - ot - 2400) : 0;
        const weeklyOn = job.weekly && paid >= RATES.weeklyMinHours * 60;
        const weeklyHours = weeklyOn ? (Math.min(paid, 2400) / 60 / 40) * 8 : 0;
        const counted = inMonth(we);
        r.weeks.push({ start: numDay(w), end: numDay(we), paidMin: paid, weeklyHours, weekOtMin: weekOt, counted });
        if (!counted) continue;
        r.weekly += weeklyHours * wageOn(job, numDay(we));
        r.otMin += weekOt;
        if (weekOt) at(we).ot += weekOt;
      }
      const pay = (k) => won([...by].reduce((a, [w, m]) => a + (m[k] / 60) * w, 0) * (k === 'paid' ? 1 : 0.5));
      r.wages = [...by].filter(([, m]) => m.paid).map(([w]) => w);
      r.base = pay('paid');
      r.weekly = won(r.weekly);
      r.night = pay('night');
      r.overtime = pay('ot');
      r.gross = r.base + r.weekly + r.night + r.overtime;
      r.ded = deductions(job, r.gross, rates(r.year));
      r.dedTotal = Object.values(r.ded).reduce((a, v) => a + v, 0);
      r.net = r.gross - r.dedTotal;
      out.push(r);
    }
    const sum = (k) => out.reduce((a, r) => a + r[k], 0);
    return { ym, jobs: out, total: { paidMin: sum('paidMin'), gross: sum('gross'), dedTotal: sum('dedTotal'), net: sum('net'), days: workDays.size } };
  }

  // ym 달의 월급날에 받는 돈: [{ date, net, jobs: [month() 의 근무지 결과] }] (월급날을 정한 근무지만)
  function received(jobsIn, shiftsIn, ym, opts) {
    const byDate = new Map();
    const list = (jobsIn || []).filter((j) => normalizeJob(j).payDay);
    for (const r of list.length ? month(list, shiftsIn, ym, { ...opts, byPay: true }).jobs : []) {
      if (!byDate.has(r.pay)) byDate.set(r.pay, { date: r.pay, net: 0, jobs: [] });
      const d = byDate.get(r.pay);
      d.net += r.net;
      d.jobs.push(r);
    }
    return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
  }
  // ym 달에 (시작해서) 일한 돈 중 다음 달에 받을 것: received() 와 같은 모양
  function upcoming(jobsIn, shiftsIn, ym, opts) {
    return received(jobsIn, shiftsIn, moveYm(ym, 1), opts)
      .map((p) => { const js = p.jobs.filter((r) => r.from.slice(0, 7) === ym); return { date: p.date, jobs: js, net: js.reduce((a, r) => a + r.net, 0) }; })
      .filter((p) => p.net > 0);
  }
  const rangeText = (r) => `${mdText(r.from)} ~ ${mdText(r.to)}`;
  // 근무지마다 기간이 같으면 "12월 1일 ~ 12월 31일", 다르면 빈 글자
  function rangeOf(list) { const s = new Set(list.map(rangeText)); return s.size === 1 ? [...s][0] : ''; }
  // 모두 같은 날 받으면 그 날짜, 근무지마다 다르거나 안 정했으면 null
  function payDate(res) {
    const act = res.jobs.filter((r) => r.gross > 0);
    const s = new Set((act.length ? act : res.jobs).map((r) => r.pay));
    return s.size === 1 ? [...s][0] : null;
  }
  const mdText = (d) => `${Number(d.slice(5, 7))}월 ${Number(d.slice(8))}일`;
  const payDayText = (n) => (n >= 31 ? '말일' : `${n}일`);
  // 고를 수 있는 "언제 일한 돈인지" (1일 · 말일이면 가운데 것은 다른 것과 같거나 헷갈려서 빼요)
  const termOptions = (n) => [
    ['prev', '지난달 1일 ~ 말일'],
    ...(n > 1 && n < 31 ? [['cut', `지난달 ${n}일 ~ 이번 달 ${n - 1}일`]] : []),
    ['this', '이번 달 1일 ~ 말일'],
  ];

  const pct = (x) => `${Number((x * 100).toFixed(4))}%`;
  const dedLabel = (k, year) => {
    const R = rates(year);
    return { incomeTax: '소득세 (3%)', localTax: '지방소득세 (0.3%)', pension: `국민연금 (${pct(R.pension)})`, health: `건강보험 (${pct(R.health)})`, care: '장기요양보험', employ: `고용보험 (${pct(R.employ)})` }[k];
  };
  // 이 결과가 몇 년 기준인지: "2026" 또는 "2026 · 2027"
  function yearText(res) {
    const act = res.jobs.filter((r) => r.gross > 0);
    const ys = [...new Set(act.map((r) => r.year))].sort();
    return ys.length ? ys.join(' · ') : String(rates(res.ym).year);
  }
  const wageText = (r) => (r.wages.length ? r.wages : [wageOn(r.job, r.from)]).map(moneyText).join(' → ');
  // 근무지 설정의 최저시급 안내 (d = 오늘)
  function minWageText() {
    const [a, b] = YEARS.slice(-2);
    return `최저시급은 ${a.year}년 ${moneyText(a.minWage)}, ${b.year}년 ${moneyText(b.minWage)}이에요. ${moneyText(a.minWage)}으로 두면 ${b.year}년 근무부터 ${moneyText(b.minWage)}으로 계산해요`;
  }
  const hoursText = (min) => { const h = Math.floor(min / 60); const mm = min % 60; return mm ? `${h}시간 ${mm}분` : `${h}시간`; };
  const moneyText = (n) => `${Math.round(n).toLocaleString('ko-KR')}원`;

  return { YEARS, rates, wageOn, pct, dedLabel, yearText, wageText, minWageText, toMin, span, normalizeJob, period, month, received, upcoming, rangeText, rangeOf, payDate, mdText, payDayText, termOptions, deductions, hoursText, moneyText };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = WorkPay;
