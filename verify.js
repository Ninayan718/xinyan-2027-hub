const puppeteer = require('/Users/yanling/.workbuddy/binaries/node/workspace/node_modules/puppeteer-core');
const path = require('path');
const os = require('os');

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const FILE = 'file://' + path.join(__dirname, 'index.html');
const OUT = path.join(__dirname, 'shots');
const fs = require('fs');
if (!fs.existsSync(OUT)) fs.mkdirSync(OUT);

// 种子数据：最近 10 天若干打卡 + 反馈 + 4 个指标的多次录入（检验趋势图）
const seed = { days: {}, cfg: { weightStart: 121 } };
for (let i = 9; i >= 0; i--) {
  const d = new Date(); d.setDate(d.getDate() - i);
  const k = d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
  seed.days[k] = {
    checks: { diary: 1, slim: i % 2 === 0 ? 1 : 0 },
    note: i === 0 ? '今天把库存又清了 3 件，慢慢来' : (i % 3 === 0 ? '记账稿又有人收藏了' : ''),
    metrics: {
      stock: 359 - i * 6,
      profit: 800 + i * 220,
      read: 180 + i * 15,
      weight: 118 - i * 0.2
    }
  };
}

(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox','--allow-file-access-from-files'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
  const errs = [];
  page.on('pageerror', e => errs.push(String(e)));
  await page.goto(FILE, { waitUntil: 'load' });
  await page.evaluate(s => localStorage.setItem('xy-2027-hub-v1', JSON.stringify(s)), seed);
  await page.reload({ waitUntil: 'load' });

  const tabs = ['today','board','plan','review'];
  for (const t of tabs) {
    await page.click(`.tabbar .tb[data-v="${t}"]`);
    await new Promise(r => setTimeout(r, 250));
    await page.screenshot({ path: path.join(OUT, t + '.png'), fullPage: true });
    console.log('shot', t);
  }

  // 交互测试：回到今日，点一个动作，写反馈
  await page.click('.tabbar .tb[data-v="today"]');
  await new Promise(r => setTimeout(r, 150));
  const before = await page.$eval('#today-prog', e => e.textContent);
  await page.click('#today-acts .chk');
  const after = await page.$eval('#today-prog', e => e.textContent);
  await page.type('#note-input', '测试反馈');
  await page.click('#note-save');
  const feedHas = await page.evaluate(() => JSON.stringify(localStorage.getItem('xy-2027-hub-v1')).includes('测试反馈'));
  console.log('interact:', before, '->', after, 'note saved:', feedHas);

  // 检查趋势图是否画出来
  await page.click('.tabbar .tb[data-v="board"]');
  await new Promise(r => setTimeout(r, 150));
  const polyline = await page.$eval('#trend-chart', e => e.querySelectorAll('polyline').length);
  console.log('trend polylines:', polyline);
  console.log('pageerrors:', errs.length ? errs : 'none');
  await browser.close();
})();
