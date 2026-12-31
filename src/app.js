/* 小言的 2027 总台 · 交互逻辑（零依赖，localStorage） */
const KEY = 'xy-2027-hub-v1';
let S = load();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const o = JSON.parse(raw);
      if (o && o.days) {
        if (!o.goalChecks) o.goalChecks = {};
        if (!o.opts) o.opts = [];
        if (!o.cfg) o.cfg = { weightStart: 121 };
        return o;
      }
    }
  } catch (e) {}
  return { days: {}, goalChecks: {}, opts: [], cfg: { weightStart: 121 } };
}
function save() { localStorage.setItem(KEY, JSON.stringify(S)); }
const DIRNAME = { money: '钱', name: '名', self: '己' };
function day(k) {
  if (!S.days[k]) S.days[k] = { checks: {}, note: '', metrics: {} };
  const d = S.days[k];
  if (!d.checks) d.checks = {};
  if (!d.metrics) d.metrics = {};
  return d;
}
function todayKey() {
  const d = new Date();
  return fmt(d);
}
function fmt(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function parseKey(k) { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); }
const WK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
function esc(s) { return String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), 1600);
}

/* 当前季度 */
function curQuarter(k) {
  const m = parseKey(k).getMonth() + 1;
  return Math.ceil(m / 3) - 1; // 0..3
}
function quarterObj(k) { return CONTENT.quarters[curQuarter(k)]; }

/* 某指标的目标（净利随季度切换） */
function targetOf(m, k) {
  if (m.dynamicTarget) return quarterObj(k).profitTarget;
  if (m.id === 'weight') return S.cfg.weightStart || 121;
  return m.target;
}

/* 取某指标最近一次录入：{val, key} */
function latestMetric(id) {
  const keys = Object.keys(S.days).filter(k => S.days[k].metrics && S.days[k].metrics[id] != null && S.days[k].metrics[id] !== '').sort();
  if (!keys.length) return null;
  const last = keys[keys.length - 1];
  return { val: Number(S.days[last].metrics[id]), key: last };
}
function metricHistory(id) {
  return Object.keys(S.days)
    .filter(k => S.days[k].metrics && S.days[k].metrics[id] != null && S.days[k].metrics[id] !== '')
    .sort()
    .map(k => ({ k, v: Number(S.days[k].metrics[id]) }));
}
function progressOf(m, val, k) {
  const tgt = targetOf(m, k);
  const start = (m.id === 'weight') ? (S.cfg.weightStart || 121) : m.start;
  if (m.lowerBetter) {
    if (val <= tgt) return 100;
    const total = start - tgt;
    return total > 0 ? Math.max(0, Math.min(100, Math.round((start - val) / total * 100))) : 0;
  } else {
    if (tgt <= 0) return 0;
    return Math.max(0, Math.min(100, Math.round(val / tgt * 100)));
  }
}

/* ===== 今日 ===== */
let curDate = todayKey();
function renderToday() {
  const d = parseKey(curDate);
  document.getElementById('today-date').textContent = (d.getMonth() + 1) + ' 月 ' + d.getDate() + ' 日';
  document.getElementById('today-week').textContent = d.getFullYear() + ' 年 · ' + WK[d.getDay()];
  document.getElementById('date-pick').value = curDate;

  const acts = CONTENT.dailyActions.slice();
  CONTENT.weeklyActions.forEach(a => { if (a.days.includes(d.getDay())) acts.push(Object.assign({}, a, { weekly: true })); });
  const rec = day(curDate);
  const done = acts.filter(a => rec.checks[a.id]).length;
  document.getElementById('today-prog').textContent = done + ' / ' + acts.length + ' 已完成';

  let h = '';
  acts.forEach(a => {
    const on = !!rec.checks[a.id];
    h += '<div class="act">'
      + '<div class="chk ' + (on ? 'on' : '') + '" data-act="' + a.id + '">✓</div>'
      + '<div class="info"><div class="nm">' + esc(a.name) + (a.weekly ? '<span class="badge">本周</span>' : '') + '</div>'
      + '<div class="ds">' + esc(a.desc) + '</div>'
      + '<span class="tool">' + esc(a.tool) + '</span></div></div>';
  });
  const box = document.getElementById('today-acts');
  box.innerHTML = h;
  box.querySelectorAll('.chk').forEach(el => el.onclick = () => {
    const id = el.dataset.act;
    const r = day(curDate);
    r.checks[id] = r.checks[id] ? 0 : 1;
    save(); renderToday(); renderReview();
  });

  document.getElementById('note-input').value = rec.note || '';
}

/* ===== 看板 ===== */
function renderBoard() {
  const q = quarterObj(curDate);
  document.getElementById('quarter-now').textContent = '当前 ' + q.q + ' · ' + q.title;

  let gh = '';
  CONTENT.metrics.forEach(m => {
    const lt = latestMetric(m.id);
    const val = lt ? lt.val : null;
    const tgt = targetOf(m, curDate);
    const pct = val != null ? progressOf(m, val, curDate) : 0;
    const unit = m.id === 'profit' ? ' 元' : (m.id === 'read' ? ' 次' : (m.id === 'stock' ? ' 件' : ' 斤'));
    const valStr = val == null ? '—' : (m.id === 'profit' ? val.toLocaleString() : val) + '<small>' + unit + '</small>';
    const tgtTxt = (m.dynamicTarget ? '本季目标 ' : '目标 ') + (m.id === 'weight' ? '≤' : (m.lowerBetter ? '→' : '≥')) + (m.id === 'profit' ? tgt.toLocaleString() : tgt);
    gh += '<div class="mcard">'
      + '<div class="nm">' + esc(m.name) + '</div>'
      + '<div class="val">' + valStr + '</div>'
      + '<div class="goal">' + tgtTxt + '</div>'
      + '<div class="bar"><i class="' + (pct >= 100 ? 'ok' : '') + '" style="width:' + pct + '%"></i></div>'
      + '<div class="pct">' + (val == null ? '还没录过' : '进度 ' + pct + '%' + (lt.key !== curDate ? ' · ' + lt.key.slice(5) : '')) + '</div>'
      + '<div class="inp"><input type="number" inputmode="decimal" placeholder="录入" id="in-' + m.id + '">'
      + '<button class="btn sm" data-save="' + m.id + '">记</button></div>'
      + '</div>';
  });
  const grid = document.getElementById('metric-grid');
  grid.innerHTML = gh;
  grid.querySelectorAll('[data-save]').forEach(b => b.onclick = () => {
    const id = b.dataset.save;
    const inp = document.getElementById('in-' + id);
    const v = parseFloat(inp.value);
    if (isNaN(v)) { toast('先填个数字'); return; }
    day(curDate).metrics[id] = v;
    if (id === 'weight') { /* 起点不自动改，见下方说明 */ }
    save(); renderBoard(); renderTrend(); toast('记好了');
  });

  // 方向卡
  document.getElementById('dir-list').innerHTML = CONTENT.directions.map(d =>
    '<div class="dir ' + d.color + '"><div class="tag">' + esc(d.tag) + '</div>'
    + '<div class="nm">' + esc(d.name) + '</div>'
    + '<div class="ln"><b>目标</b>　' + esc(d.goal) + '</div>'
    + '<div class="ln"><b>路径</b>　' + esc(d.path) + '</div>'
    + '<div class="ln"><b>打法</b>　' + esc(d.method) + '</div></div>'
  ).join('');
}

/* 趋势图 */
function renderTrend() {
  const sel = document.getElementById('trend-metric');
  if (!sel.options.length) {
    CONTENT.metrics.forEach(m => {
      const o = document.createElement('option'); o.value = m.id; o.textContent = m.name; sel.appendChild(o);
    });
    sel.onchange = renderTrend;
  }
  const id = sel.value || CONTENT.metrics[0].id;
  const m = CONTENT.metrics.find(x => x.id === id);
  const hist = metricHistory(id);
  const box = document.getElementById('trend-chart');
  const leg = document.getElementById('trend-legend');
  document.getElementById('trend-tag').textContent = hist.length + ' 条记录';

  if (hist.length < 2) {
    box.innerHTML = '<div class="empty">至少录入 2 次，这里就会画出趋势线</div>';
    leg.innerHTML = '';
    return;
  }
  const W = 460, H = 150, padL = 40, padR = 12, padT = 16, padB = 28;
  const vals = hist.map(p => p.v);
  const tgt = targetOf(m, curDate);
  let min = Math.min.apply(null, vals), max = Math.max.apply(null, vals);
  // 目标线只在与当前数据同一量级时纳入量程，否则（如库存目标 0、当前 300+）会把波动压扁
  const dataSpan = max - min || 1;
  const tgtNear = tgt >= min - dataSpan * 0.6 && tgt <= max + dataSpan * 0.6;
  const tgtLine = tgtNear;
  if (tgtLine) { min = Math.min(min, tgt); max = Math.max(max, tgt); }
  if (min === max) { min -= 1; max += 1; }
  const span = max - min;
  const x = i => padL + (i / (hist.length - 1)) * (W - padL - padR);
  const y = v => padT + (1 - (v - min) / span) * (H - padT - padB);

  let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg">';
  // 网格 + y 刻度
  for (let g = 0; g <= 2; g++) {
    const v = min + span * g / 2, yy = y(v);
    s += '<line x1="' + padL + '" y1="' + yy + '" x2="' + (W - padR) + '" y2="' + yy + '" stroke="#E5DCCB" stroke-width="1"/>';
    s += '<text x="' + (padL - 5) + '" y="' + (yy + 3) + '" text-anchor="end" font-size="9" fill="#8A8577">' + Math.round(v) + '</text>';
  }
  if (tgtLine) {
    const ty = y(tgt);
    s += '<line x1="' + padL + '" y1="' + ty + '" x2="' + (W - padR) + '" y2="' + ty + '" stroke="#2E7D5B" stroke-width="1" stroke-dasharray="4 3"/>';
  }
  const pts = hist.map((p, i) => x(i) + ',' + y(p.v)).join(' ');
  s += '<polyline fill="none" stroke="#C1442E" stroke-width="2" stroke-linejoin="round" points="' + pts + '"/>';
  hist.forEach((p, i) => {
    s += '<circle cx="' + x(i) + '" cy="' + y(p.v) + '" r="3" fill="#C1442E"/>';
  });
  // x 轴首末日期
  s += '<text x="' + padL + '" y="' + (H - 8) + '" font-size="9" fill="#8A8577">' + hist[0].k.slice(5) + '</text>';
  s += '<text x="' + (W - padR) + '" y="' + (H - 8) + '" text-anchor="end" font-size="9" fill="#8A8577">' + hist[hist.length - 1].k.slice(5) + '</text>';
  s += '</svg>';
  box.innerHTML = s;
  leg.innerHTML = '<span><i style="background:#C1442E"></i>' + esc(m.name) + '</span>'
    + '<span><i style="background:#2E7D5B"></i>目标 ' + (m.id === 'profit' ? '本季 ' : '') + tgt + '</span>';
}

/* ===== 安排 ===== */
function renderPlan() {
  let h = '<div style="font-size:12px;color:#8A8577;margin-bottom:4px">每日</div>';
  CONTENT.dailyActions.forEach(a => {
    h += '<div class="act"><div class="info"><div class="nm">' + esc(a.name) + '</div>'
      + '<div class="ds">' + esc(a.desc) + '</div><span class="tool">' + esc(a.tool) + '</span></div></div>';
  });
  h += '<div style="font-size:12px;color:#8A8577;margin:14px 0 4px">每周</div>';
  CONTENT.weeklyActions.forEach(a => {
    const wk = a.days.map(x => WK[x]).join('／');
    h += '<div class="act"><div class="info"><div class="nm">' + esc(a.name) + '<span class="badge">' + wk + '</span></div>'
      + '<div class="ds">' + esc(a.desc) + '</div><span class="tool">' + esc(a.tool) + '</span></div></div>';
  });
  document.getElementById('plan-acts').innerHTML = h;
  document.getElementById('plan-donts').innerHTML = CONTENT.donts.map(x => '<li>' + esc(x) + '</li>').join('');
  document.getElementById('plan-risks').innerHTML = CONTENT.risks.map(r =>
    '<div class="ri"><div class="r">' + esc(r.risk) + '</div>'
    + '<div class="s">信号：' + esc(r.signal) + '</div>'
    + '<div class="p">预案：' + esc(r.plan) + '</div></div>'
  ).join('');
  document.getElementById('plan-ending').innerHTML = CONTENT.ending.map(x => '<li>' + esc(x) + '</li>').join('');
}

/* ===== 回看 ===== */
function renderReview() {
  const allKeys = Object.keys(S.days);
  let totalChecks = 0, noteDays = 0;
  allKeys.forEach(k => {
    const d = S.days[k];
    totalChecks += Object.values(d.checks || {}).filter(Boolean).length;
    if ((d.note || '').trim()) noteDays++;
  });
  document.getElementById('summ').innerHTML =
    '<div class="s"><div class="n">' + allKeys.length + '</div><div class="l">留痕天数</div></div>'
    + '<div class="s"><div class="n">' + totalChecks + '</div><div class="l">动作打卡次</div></div>'
    + '<div class="s"><div class="n">' + noteDays + '</div><div class="l">一句话反馈</div></div>';

  // 近 35 天热力
  const today = parseKey(todayKey());
  let cells = '', full = 0, any = 0;
  for (let i = 34; i >= 0; i--) {
    const dt = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    const k = fmt(dt);
    const d = S.days[k];
    const n = d ? Object.values(d.checks || {}).filter(Boolean).length : 0;
    if (n > 0) any++;
    if (n >= 2) full++;
    const cls = n >= 2 ? 'on' : (n === 1 ? 'part' : '');
    cells += '<div class="cell ' + cls + '" title="' + k + ' · ' + n + ' 项">' + dt.getDate() + '</div>';
  }
  document.getElementById('heat').innerHTML = cells;
  document.getElementById('heat-note').textContent = '近 35 天：有动作 ' + any + ' 天，其中做满 2 项及以上 ' + full + ' 天。（每日固定动作 3 项，图上数字是日期）';

  // 反馈流
  const notes = allKeys.filter(k => (S.days[k].note || '').trim()).sort().reverse();
  document.getElementById('feed').innerHTML = notes.length
    ? notes.map(k => '<div class="feed"><div class="fd">' + k + ' · ' + WK[parseKey(k).getDay()] + '</div><div class="ft">' + esc(S.days[k].note) + '</div></div>').join('')
    : '<div class="empty">还没有一句话反馈，去「今日」写第一句吧</div>';
}

/* ===== 目标树 ===== */
let treeLevel = 'month';
function devHint(g, monthId) {
  if (!g.metric) return '';
  const lt = latestMetric(g.metric);
  if (!lt) return '';
  const v = lt.val, t = g.target;
  const reached = g.dirRule === 'lower' ? (v <= t) : (v >= t);
  if (reached) return '<span class="dev good">✓ 已到 ' + v + (g.metric === 'profit' ? ' 元' : '') + '</span>';
  const [yy, mm] = monthId.split('-').map(Number);
  const monthStart = new Date(yy, mm - 1, 1);
  const monthEnd = new Date(yy, mm, 0);
  const now = parseKey(todayKey());
  if (now < monthStart) return ''; // 还没到这个月
  if (now > monthEnd) return '<span class="dev bad">⚠ 月末未达标（记 ' + v + '，目标 ' + t + '）</span>';
  // 当月：按时间进度给提示
  const dayOfMonth = now.getDate(), daysInMonth = monthEnd.getDate();
  const frac = dayOfMonth / daysInMonth;
  const start = g.metric === 'stock' ? 359 : 0;
  const should = start + (t - start) * frac;
  const lagging = g.dirRule === 'lower' ? (v > should) : (v < should);
  if (lagging && frac > 0.25) return '<span class="dev bad">⚠ 进度偏慢（现 ' + v + ' / 此时应约 ' + Math.round(should) + '）</span>';
  return '<span class="dev good">节奏正常（现 ' + v + ' → 目标 ' + t + '）</span>';
}
function renderTree() {
  const q = quarterObj(curDate);
  document.getElementById('tree-q').textContent = '当前 ' + q.q;
  const nowMonth = todayKey().slice(0, 7);
  // 未到 2027 时默认聚焦 1 月（标「开年」），进入 2027 后跟随真实月份
  const beforeStart = nowMonth < '2027-01';
  const focusMonth = beforeStart ? '2027-01' : nowMonth;

  // 月度
  let h = '';
  CONTENT.months.forEach(m => {
    const done = m.goals.filter(g => S.goalChecks[g.id]).length;
    const isNow = m.id === focusMonth;
    const isPast = m.id < nowMonth;
    h += '<div class="mon ' + (isNow ? 'now' : (isPast ? 'past' : '')) + '">'
      + '<div class="mon-h" data-mon="' + m.id + '"><span class="ml">' + m.label + '</span>'
      + '<span class="mq">' + m.q + '</span>'
      + (isNow ? '<span class="here">' + (beforeStart ? '开年' : '本月') + '</span>' : '')
      + '<span class="mp">' + done + ' / ' + m.goals.length + '</span></div>'
      + '<div class="mon-b" id="mb-' + m.id + '" style="' + (isNow ? '' : 'display:none') + '">';
    m.goals.forEach(g => {
      const on = !!S.goalChecks[g.id];
      h += '<div class="goal"><div class="chk ' + (on ? 'on' : '') + '" data-g="' + g.id + '">✓</div>'
        + '<div class="gm ' + (on ? 'done' : '') + '"><span class="gdir ' + g.dir + '">' + DIRNAME[g.dir] + '</span>'
        + esc(g.text) + devHint(g, m.id) + '</div></div>';
    });
    h += '</div></div>';
  });
  const mb = document.getElementById('tree-month');
  mb.innerHTML = h;
  mb.querySelectorAll('.mon-h').forEach(el => el.onclick = () => {
    const b = document.getElementById('mb-' + el.dataset.mon);
    b.style.display = b.style.display === 'none' ? '' : 'none';
  });
  mb.querySelectorAll('.chk[data-g]').forEach(el => el.onclick = () => {
    const id = el.dataset.g;
    S.goalChecks[id] = S.goalChecks[id] ? 0 : 1;
    save(); renderTree();
  });

  // 周度
  document.getElementById('tree-week').innerHTML = CONTENT.weekRhythm.map(r =>
    '<div class="card"><div class="row" style="margin-bottom:4px"><span class="gdir ' + r.dir + '">' + DIRNAME[r.dir] + '</span></div>'
    + '<p>' + esc(r.text) + '</p></div>'
  ).join('') + '<div class="card"><h4>固定节奏（在「今日」打勾）</h4>'
    + CONTENT.weeklyActions.map(a => '<p class="note">· ' + esc(a.days.map(d => WK[d]).join('／')) + '　' + esc(a.name) + '：' + esc(a.desc) + '</p>').join('')
    + '</div>';

  // 日度
  document.getElementById('tree-day').innerHTML = '<div class="card">'
    + CONTENT.dailyActions.map(a => '<div class="act"><div class="info"><div class="nm">' + esc(a.name) + '</div>'
      + '<div class="ds">' + esc(a.desc) + '</div><span class="tool">' + esc(a.tool) + '</span></div></div>').join('')
    + '</div><p class="note">每天在「今日」页打勾、写一句话反馈即可。</p>';

  // 季度
  document.getElementById('tree-quarters').innerHTML = CONTENT.quarters.map(x =>
    '<div class="qcard ' + (x.q === q.q ? 'now' : '') + '"><div class="qh">'
    + '<span class="qtag">' + x.q + '</span><span class="qtitle">' + esc(x.title) + '</span>'
    + (x.q === q.q ? '<span class="badge">本季</span>' : '') + '</div>'
    + '<ul>' + x.items.map(i => '<li>' + esc(i) + '</li>').join('') + '</ul></div>'
  ).join('');
}

/* ===== 优化记录 ===== */
let optDir = 'money';
function renderOpt() {
  const list = (S.opts || []).slice().sort((a, b) => (b.date + b.id).localeCompare(a.date + a.id));
  document.getElementById('opt-count').textContent = list.length + ' 条';
  document.getElementById('opt-list').innerHTML = list.length
    ? list.map(o => '<div class="opt"><button class="odel" data-oid="' + o.id + '">删除</button>'
        + '<div class="oh"><span class="od">' + o.date + '</span>'
        + '<span class="gdir ' + o.dir + '">' + DIRNAME[o.dir] + '</span>'
        + '<span>' + esc(o.by || '复盘') + '</span></div>'
        + '<div class="op">' + esc(o.problem) + '</div>'
        + (o.cause ? '<div class="oc">原因：' + esc(o.cause) + '</div>' : '')
        + (o.action ? '<div class="oa"><b>调整：</b>' + esc(o.action) + '</div>' : '')
        + '</div>').join('')
    : '<div class="empty">还没有优化记录。每周日 / 每月初复盘后，把「卡点 + 怎么调」记一条。</div>';
  document.querySelectorAll('.odel[data-oid]').forEach(b => b.onclick = () => {
    S.opts = S.opts.filter(o => o.id !== b.dataset.oid);
    save(); renderOpt(); toast('已删');
  });
}

/* ===== 页签 & 事件 ===== */
document.querySelectorAll('.tabbar .tb').forEach(tb => tb.onclick = () => {
  document.querySelectorAll('.tabbar .tb').forEach(x => x.classList.remove('on'));
  document.querySelectorAll('.view').forEach(x => x.classList.remove('on'));
  tb.classList.add('on');
  document.getElementById('v-' + tb.dataset.v).classList.add('on');
  window.scrollTo(0, 0);
});

document.querySelectorAll('#tree-level .chip').forEach(c => c.onclick = () => {
  document.querySelectorAll('#tree-level .chip').forEach(x => x.classList.remove('on'));
  c.classList.add('on');
  treeLevel = c.dataset.l;
  document.getElementById('tree-month').style.display = treeLevel === 'month' ? '' : 'none';
  document.getElementById('tree-week').style.display = treeLevel === 'week' ? '' : 'none';
  document.getElementById('tree-day').style.display = treeLevel === 'day' ? '' : 'none';
});
document.querySelectorAll('#opt-dir .chip').forEach(c => c.onclick = () => {
  document.querySelectorAll('#opt-dir .chip').forEach(x => x.classList.remove('on'));
  c.classList.add('on'); optDir = c.dataset.d;
});
document.getElementById('opt-add').onclick = () => {
  const p = document.getElementById('opt-problem').value.trim();
  if (!p) { toast('至少写一句卡在哪'); return; }
  S.opts.push({
    id: Date.now() + '', date: todayKey(), dir: optDir, by: '我记的',
    problem: p, cause: document.getElementById('opt-cause').value.trim(),
    action: document.getElementById('opt-action').value.trim()
  });
  document.getElementById('opt-problem').value = '';
  document.getElementById('opt-cause').value = '';
  document.getElementById('opt-action').value = '';
  save(); renderOpt(); toast('记下了');
};

document.getElementById('date-pick').onchange = e => {
  if (!e.target.value) return;
  curDate = e.target.value; renderToday(); renderBoard(); renderTrend();
};
document.getElementById('note-save').onclick = () => {
  day(curDate).note = document.getElementById('note-input').value.trim();
  save(); renderReview(); toast('这句留好了');
};

// 体重起点可改（在看板数字区下方追加说明 + 修改入口），放在看板渲染后一次性注入
function injectWeightCfg() {
  const p = document.getElementById('v-board').querySelector('.note');
  const wrap = document.createElement('div');
  wrap.className = 'card';
  wrap.style.padding = '10px 13px';
  wrap.innerHTML = '<div class="row"><span style="font-size:12px;color:#8A8577;flex:1">体重起点（用于算进度）</span>'
    + '<input type="number" id="wstart" style="width:74px;padding:5px 8px;font-size:12px" value="' + (S.cfg.weightStart || 121) + '">'
    + '<button class="btn ghost sm" id="wsave">保存</button></div>'
    + '<p class="note" style="margin-top:5px">默认 121（来自账号简介「121➡️105」）；若现在不是这个数，改了重算进度。</p>';
  p.parentNode.insertBefore(wrap, p.nextSibling);
  document.getElementById('wsave').onclick = () => {
    const v = parseFloat(document.getElementById('wstart').value);
    if (isNaN(v) || v <= 105) { toast('起点要大于 105'); return; }
    S.cfg.weightStart = v; save(); renderBoard(); toast('起点已改');
  };
}

// 导出 / 导入
document.getElementById('btn-export').onclick = () => {
  const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = '2027总台备份-' + todayKey() + '.json';
  a.click(); toast('备份已下载');
};
document.getElementById('btn-import').onclick = () => document.getElementById('file-import').click();
document.getElementById('file-import').onchange = e => {
  const f = e.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const o = JSON.parse(r.result);
      if (!o || !o.days) throw 0;
      S = o; if (!S.cfg) S.cfg = { weightStart: 121 };
      if (!S.goalChecks) S.goalChecks = {}; if (!S.opts) S.opts = [];
      save(); renderToday(); renderBoard(); renderTrend(); renderTree(); renderOpt(); renderReview(); toast('恢复成功');
    } catch (err) { toast('文件格式不对'); }
  };
  r.readAsText(f);
};

// 初始化
document.getElementById('subtitle').textContent = CONTENT.subtitle;
injectWeightCfg();
renderToday(); renderTree(); renderBoard(); renderTrend(); renderOpt(); renderPlan(); renderReview();
