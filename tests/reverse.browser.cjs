const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const words = require('../reverse.json');
const {characters} = require('../assets/kanji/strokes.json');
assert.equal(Object.keys(words).length, 260);
const signatures = new Map();
for (const word of Object.keys(words)) {
  assert.equal(word.length, 4);
  assert.match(words[word], /^[ぁ-ん]+$/);
  signatures.set([...word].map(c => characters[c].paths.at(-1)).join('|'), word);
}
assert.equal(signatures.size, Object.keys(words).length);
(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium'});
  try {
    const p = await browser.newPage({viewport:{width:360,height:740}});
    p.setDefaultTimeout(3000);
    await p.goto('http://127.0.0.1:8018/');
    await p.click('a[href="reverse.html"]');
    const seen = new Set();
    for (let i = 0; i < 10; i++) {
      await p.click('#action');
      await p.waitForFunction(() => [...document.querySelectorAll('svg path:first-child')].every(el => el.style.visibility === 'visible'));
      const first = await p.locator('svg path:first-child').evaluateAll(paths => paths.map(el => el.getAttribute('d')));
      assert.equal(first.length, 4);
      const word = signatures.get(first.join('|'));
      assert.ok(word && !seen.has(word));
      seen.add(word);
      if (i === 0) await p.keyboard.press('Space');
      else await p.click('#action');
      const frozen = await p.innerHTML('#board');
      await p.waitForTimeout(60);
      assert.equal(await p.innerHTML('#board'), frozen);
      await p.fill('#answer', i % 2 ? word : words[word]);
      await p.press('#answer', 'Enter');
      assert.match(await p.textContent('#status'), /^正解/);
    }
    assert.match(await p.textContent('#help'), /10 \/ 10/);
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await p.click('#action');
    await p.click('#action');
    await p.fill('#answer', '誤答');
    await p.click('form button');
    assert.match(await p.textContent('#status'), /^不正解/);
    await p.click('#action');
    await p.waitForFunction(() => document.querySelector('#status').textContent.startsWith('時間切れ'), null, {timeout:18000});
    assert.equal(await p.textContent('#score'), '0 点');
    console.log('PASS reverse strokes, freeze, ten rounds, replay, wrong answer and timeout');
  } finally { await browser.close(); }
})();
