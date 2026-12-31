const puppeteer = require('/Users/yanling/.workbuddy/binaries/node/workspace/node_modules/puppeteer-core');
const path = require('path');
const fs = require('fs');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const FILE = 'file://' + path.join(__dirname, 'index.html');
const OUT = path.join(__dirname, 'shots');
if (!fs.existsSync(OUT)) fs.mkdirSync(OUT);

const seed = { days: {}, goalChecks: {}, opts: [], cfg: {} };
const ym = '2027-01';
for (let i = 9; i >= 0; i--) {
  const d = new Date(2027, 0, 20 - i);
  const k = d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
  seed.days[k] = {
    checks: { kid: 1, slim: i % 2 === 0 ? 1 : 0 },
    note: i === 0 ? '今天陪儿子认了 5 个字，广告也调了一轮' : (i % 3 === 0 ? '读完《XX》' : ''),
    metrics: { newProduct: i >= 5 ? 1 : 0, weight: 110.5 + (i % 3) * 0.4, books: 3 + Math.floor(i / 2), profit: 1200 + i * 300 }
  };
}
seed.opts = [{ id: '1', date: '2027-01-18', dir: 'money', by: '复盘', problem: '本月还没上架新品', cause: '选品卡在验证', action: '周二固定留 1 小时选品' }];

(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox','--allow-file-access-from-files'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
  const errs = [];
  page.on('pageerror', e => errs.push(String(e)));
  await page.goto(FILE, { waitUntil: 'load' });
  await page.evaluate(s => localStorage.setItem('xy-2027-hub-v1', JSON.stringify(s)), seed);
  await page.reload({ waitUntil: 'load' });

  const tabs = ['today','tree','board','opt','plan','review'];
  for (const t of tabs) {
    await page.click(`.tabbar .tb[data-v="${t}"]`);
    await new Promise(r => setTimeout(r, 200));
    await page.screenshot({ path: path.join(OUT, 'v3-' + t + '.png'), fullPage: true });
    console.log('shot', t);
  }

  // 看板四张卡文本
  await page.click('.tabbar .tb[data-v="board"]');
  await new Promise(r => setTimeout(r, 120));
  const cards = await page.$$eval('#metric-grid .mcard', els => els.map(e => e.querySelector('.nm').textContent + '=' + e.querySelector('.val').textContent.trim()));
  console.log('metrics:', cards.join(' | '));

  // 目标树勾选
  await page.click('.tabbar .tb[data-v="tree"]');
  await new Promise(r => setTimeout(r, 120));
  const gbefore = await page.$eval('#tree-month .mon.now .mp', e => e.textContent);
  await page.click('#tree-month .mon.now .chk[data-g]');
  const gafter = await page.$eval('#tree-month .mon.now .mp', e => e.textContent);
  console.log('goal check:', gbefore, '->', gafter);

  // 优化新增
  await page.click('.tabbar .tb[data-v="opt"]');
  await new Promise(r => setTimeout(r, 120));
  await page.type('#opt-problem', '本周还没读完一本书');
  await page.click('#opt-add');
  console.log('opt count:', await page.$eval('#opt-count', e => e.textContent));

  // 趋势
  await page.click('.tabbar .tb[data-v="board"]');
  await new Promise(r => setTimeout(r, 120));
  console.log('trend polylines:', await page.$eval('#trend-chart', e => e.querySelectorAll('polyline').length));
  await page.click('.tabbar .tb[data-v="plan"]');
  await new Promise(r => setTimeout(r, 120));
  console.log('plan板块 calendar/body/reading:', !!(await page.$('#plan-calendar')), !!(await page.$('#plan-body')), !!(await page.$('#plan-reading')));
  console.log('pageerrors:', errs.length ? errs : 'none');
  await browser.close();
})();
