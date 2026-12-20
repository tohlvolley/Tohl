const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const {bank} = require('../proof.js');

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium'});
  try {
    const page = await browser.newPage({viewport: {width: 360, height: 740}});
    page.setDefaultTimeout(4000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto('http://127.0.0.1:8018/');
    await page.click('a[href="proof.html"]');
    await page.click('#sound');
    assert.equal(await page.getAttribute('#sound', 'aria-pressed'), 'false');
    await page.click('#sound');
    assert.equal(await page.getAttribute('#sound', 'aria-pressed'), 'true');
    for (let i = 0; i < 10; i++) {
      if (i === 9) assert.equal(await page.textContent('#number'), '最終問題');
      const shown = await page.textContent('#word');
      const [answer] = bank.find(([word, , typo]) => [word, typo].includes(shown));
      if (answer === shown) {
        await page.click('#keep');
      } else {
        const pos = [...shown].findIndex((c, n) => answer[n] !== c);
        await page.locator('#word button').nth(pos).click();
        await page.fill('#edit', '二字');
        await page.click('form button');
        assert.ok(await page.isVisible('small'));
        await page.fill('#edit', answer[pos]);
        await page.press('#edit', 'Enter');
      }
      assert.match(await page.textContent('#feedback'), /^○/);
      assert.equal(await page.textContent('#word'), answer);
      assert.equal(await page.textContent('#combo'), (i + 1) + ' 連続正解！');
      assert.ok(await page.locator('#burst i').count() > 0);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await page.click('#next');
    }
    assert.match(await page.textContent('#rank'), /全問正解/);
    assert.equal(await page.textContent('#total'), '10 / 10');
    await page.click('#next');
    await page.click('#word button');
    await page.fill('#edit', 'あ');
    await page.click('form button');
    assert.match(await page.textContent('#feedback'), /^×/);
    assert.equal(await page.textContent('#score'), '正解 0 / 10');
    assert.deepEqual(errors, []);
    console.log('PASS mobile correction, keep, invalid input, results, replay and incorrect answer');
  } finally {
    await browser.close();
  }
})();
