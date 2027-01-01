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
const DIRNAME = { money: '钱', body: '身心', learn: '学习', kid: '育儿', hobby: '爱好' };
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

/* 月度指标（本月上架新品、本月净利）：只看当前自然月的录入 */
const MONTHLY_IDS = ['newProduct', 'profit'];
function curMonth() { return curDate.slice(0, 7); }

/* 取某指标的值：月度指标取当月最新，其余取全局最近一次 */
function latestMetric(id) {
  const prefix = MONTHLY_IDS.includes(id) ? curMonth() : null;
  const keys = Object.keys(S.days)
    .filter(k => S.days[k].metrics && S.days[k].metrics[id] != null && S.days[k].metrics[id] !== '')
    .filter(k => !prefix || k.slice(0, 7) === prefix)
    .sort();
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
/* 返回 {pct, barClass, statusText}：mode = upto / maintain / observe */
function metricStatus(m, val) {
  if (val == null) return { pct: 0, barClass: '', statusText: '还没录过' };
  if (m.mode === 'observe') return { pct: 0, barClass: '', statusText: '仅记录 · 不设目标' };
  if (m.mode === 'maintain') {
    const tol = m.tolerance || 2, d = Math.abs(val - m.target);
    if (d <= tol) return { pct: 100, barClass: 'ok', statusText: '稳在 ' + m.target + ' 斤附近 ✓' };
    return { pct: Math.max(8, 100 - d * 15), barClass: '', statusText: (val > m.target ? '偏重 ' : '偏轻 ') + d + ' 斤' };
  }
  // upto
  const pct = m.target > 0 ? Math.max(0, Math.min(100, Math.round(val / m.target * 100))) : 0;
  return { pct, barClass: pct >= 100 ? 'ok' : '', statusText: '进度 ' + pct + '%' + (pct >= 100 ? ' ✓ 已达成' : '') };
}
function goalText(m) {
  if (m.mode === 'observe') return '仅记录观察，不设硬目标';
  if (m.mode === 'maintain') return '维持 ' + m.target + ' 斤（±' + (m.tolerance || 2) + ' 斤内算稳）';
  return '目标 ≥' + m.target;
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
    const st = metricStatus(m, val);
    const valStr = val == null ? '—' : (m.id === 'profit' ? val.toLocaleString() : val) + '<small> ' + esc(m.unit) + '</small>';
    const showBar = m.mode !== 'observe';
    const when = (lt && lt.key !== curDate && !MONTHLY_IDS.includes(m.id)) ? ' · ' + lt.key.slice(5) : '';
    gh += '<div class="mcard">'
      + '<div class="nm">' + esc(m.name) + '</div>'
      + '<div class="val">' + valStr + '</div>'
      + '<div class="goal">' + esc(goalText(m)) + '</div>'
      + (showBar ? '<div class="bar"><i class="' + st.barClass + '" style="width:' + st.pct + '%"></i></div>' : '')
      + '<div class="pct">' + esc(st.statusText) + when + '</div>'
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
    save(); renderBoard(); renderTrend(); renderTree(); toast('记好了');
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
  const hasTgt = m.mode !== 'observe';
  const tgt = hasTgt ? m.target : null;
  let min = Math.min.apply(null, vals), max = Math.max.apply(null, vals);
  // 目标线只在与当前数据同一量级时纳入量程，否则会把波动压扁
  let tgtLine = false;
  if (tgt != null) {
    const dataSpan = max - min || 1;
    tgtLine = tgt >= min - dataSpan * 0.6 && tgt <= max + dataSpan * 0.6;
    if (tgtLine) { min = Math.min(min, tgt); max = Math.max(max, tgt); }
  }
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
    + (tgtLine ? '<span><i style="background:#2E7D5B"></i>' + (m.mode === 'maintain' ? '维持 ' : '目标 ') + tgt + '</span>' : '');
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
  document.getElementById('heat-note').textContent = '近 35 天：有动作 ' + any + ' 天，其中做满 2 项及以上 ' + full + ' 天。（徽标数字是日期；做满 2 项算「全做」，只做一项也算没断）';

  // 反馈流
  const notes = allKeys.filter(k => (S.days[k].note || '').trim()).sort().reverse();
  document.getElementById('feed').innerHTML = notes.length
    ? notes.map(k => '<div class="feed"><div class="fd">' + k + ' · ' + WK[parseKey(k).getDay()] + '</div><div class="ft">' + esc(S.days[k].note) + '</div></div>').join('')
    : '<div class="empty">还没有一句话反馈，去「今日」写第一句吧</div>';
}

/* ===== 目标树 ===== */
let treeLevel = 'month';
function monthMetricVal(id, monthId) {
  const keys = Object.keys(S.days)
    .filter(k => k.slice(0, 7) === monthId && S.days[k].metrics && S.days[k].metrics[id] != null && S.days[k].metrics[id] !== '')
    .sort();
  if (!keys.length) return null;
  return Number(S.days[keys[keys.length - 1]].metrics[id]);
}
function devHint(g, monthId) {
  if (!g.metric) return '';
  const [yy, mm] = monthId.split('-').map(Number);
  const monthEnd = new Date(yy, mm, 0);
  const now = parseKey(todayKey());
  if (now < new Date(yy, mm - 1, 1)) return ''; // 还没到这个月

  if (g.dirRule === 'maintain') {
    const lt = latestMetric(g.metric);
    if (!lt) return '';
    const d = Math.abs(lt.val - g.target);
    return d <= (g.tolerance || 2)
      ? '<span class="dev good">✓ 稳在 ' + g.target + ' 斤附近</span>'
      : '<span class="dev bad">⚠ 偏离 ' + g.target + ' 约 ' + d + ' 斤</span>';
  }
  // 月度硬指标（如本月上架新品）：取该月录入值
  const v = monthMetricVal(g.metric, monthId);
  if (v == null) return '';
  if (v >= g.target) return '<span class="dev good">✓ 本月已记 ' + v + ' / ' + g.target + '</span>';
  if (now > monthEnd) return '<span class="dev bad">⚠ 该月记 ' + v + '，未达 ' + g.target + '</span>';
  return '<span class="dev">本月已记 ' + v + ' / ' + g.target + '</span>';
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
  curDate = e.target.value; renderToday(); renderBoard(); renderTrend(); renderTree();
};
document.getElementById('note-save').onclick = () => {
  day(curDate).note = document.getElementById('note-input').value.trim();
  save(); renderReview(); toast('这句留好了');
};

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
      S = o; if (!S.cfg) S.cfg = {};
      if (!S.goalChecks) S.goalChecks = {}; if (!S.opts) S.opts = [];
      save(); renderToday(); renderBoard(); renderTrend(); renderTree(); renderOpt(); renderReview(); toast('恢复成功');
    } catch (err) { toast('文件格式不对'); }
  };
  r.readAsText(f);
};

// 初始化
document.getElementById('subtitle').textContent = CONTENT.subtitle;
renderToday(); renderTree(); renderBoard(); renderTrend(); renderOpt(); renderPlan(); renderReview();
