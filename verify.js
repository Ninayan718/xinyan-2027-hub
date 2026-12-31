const puppeteer = require('/Users/yanling/.workbuddy/binaries/node/workspace/node_modules/puppeteer-core');
const path = require('path');
const fs = require('fs');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const FILE = 'file://' + path.join(__dirname, 'index.html');
const OUT = path.join(__dirname, 'shots');
if (!fs.existsSync(OUT)) fs.mkdirSync(OUT);

const seed = { days: {}, goalChecks: {}, opts: [], cfg: { weightStart: 121 } };
for (let i = 9; i >= 0; i--) {
  const d = new Date(); d.setDate(d.getDate() - i);
  const k = d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
  seed.days[k] = {
    checks: { diary: 1, slim: i % 2 === 0 ? 1 : 0 },
    note: i === 0 ? '今天把库存又清了 3 件，慢慢来' : (i % 3 === 0 ? '记账稿又有人收藏了' : ''),
    metrics: { stock: 359 - i * 6, profit: 800 + i * 220, read: 180 + i * 15, weight: 118 - i * 0.2 }
  };
}
seed.opts = [{ id: '1', date: '2026-12-30', dir: 'money', by: '复盘', problem: '库存下降偏慢', cause: '清货没排进每周', action: '每周二定 2 个 SKU 降价' }];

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
    await new Promise(r => setTimeout(r, 220));
    await page.screenshot({ path: path.join(OUT, 'v2-' + t + '.png'), fullPage: true });
    console.log('shot', t);
  }

  // 目标树：勾选一个月度目标
  await page.click('.tabbar .tb[data-v="tree"]');
  await new Promise(r => setTimeout(r, 120));
  const gbefore = await page.$eval('#tree-month .mon.now .mp', e => e.textContent);
  await page.click('#tree-month .mon.now .chk[data-g]');
  const gafter = await page.$eval('#tree-month .mon.now .mp', e => e.textContent);
  console.log('goal check:', gbefore, '->', gafter);

  // 切换周度/日度
  await page.click('#tree-level .chip[data-l="week"]');
  const weekDisp = await page.$eval('#tree-week', e => getComputedStyle(e).display);
  await page.click('#tree-level .chip[data-l="month"]');
  console.log('week view display:', weekDisp);

  // 优化：新增一条
  await page.click('.tabbar .tb[data-v="opt"]');
  await new Promise(r => setTimeout(r, 120));
  await page.type('#opt-problem', '3月过半库存还 230');
  await page.type('#opt-cause', '广告加热没控住');
  await page.type('#opt-action', '先加否定再降竞价');
  await page.click('#opt-add');
  const optCount = await page.$eval('#opt-count', e => e.textContent);
  console.log('opt count:', optCount);

  // 趋势图
  await page.click('.tabbar .tb[data-v="board"]');
  await new Promise(r => setTimeout(r, 120));
  const polyline = await page.$eval('#trend-chart', e => e.querySelectorAll('polyline').length);
  console.log('trend polylines:', polyline);
  console.log('pageerrors:', errs.length ? errs : 'none');
  await browser.close();
})();
