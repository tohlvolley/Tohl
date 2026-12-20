const assert = require('node:assert/strict');
const {chromium} = require('playwright');
(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium'});
  try {
    const p = await browser.newPage({viewport:{width:360,height:800}});
    const errors = [];
    p.on('pageerror', e => errors.push(e.message));
    p.setDefaultTimeout(3000);
    await p.goto('http://127.0.0.1:8018/');
    await p.click('a[href^="panel.html"]');
    await p.setInputFiles('#files', ['red','blue','yellow','green','pink'].map(color => ({
      name:color+'.svg',mimeType:'image/svg+xml',
      buffer:Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><circle cx="200" cy="150" r="140" fill="'+color+'"/></svg>')
    })));
    await p.selectOption('#count','2');
    await p.selectOption('#speed','1');
    const modes = p.locator('.item select:first-of-type');
    await modes.nth(1).selectOption('blur');
    await modes.nth(2).selectOption('zoom');
    await modes.nth(3).selectOption('full');
    await p.fill('.genre','動物');
    await p.click('#start');
    assert.equal(await p.textContent('#board b'),'動物');
    await p.click('#board button:nth-child(2)');
    assert.ok(await p.isHidden('#photo'));
    await p.click('#go');
    await p.click('#mask button');
    await p.keyboard.press('1');
    await p.keyboard.press('2');
    await p.waitForTimeout(1100);
    assert.equal(await p.locator('#mask [data-open]').count(),1);
    assert.match(await p.textContent('#status'),/チーム1/);
    await p.click('#no');
    await p.keyboard.press('1');
    assert.ok(await p.isHidden('#yes'));
    await p.click('#teams button:nth-child(2)');
    await p.click('#yes');
    assert.match(await p.textContent('#teams'),/1匙/);
    for (const [i,mode] of ['blur','zoom','full','panel'].entries()) {
      await p.click('#next');
      assert.ok(await p.isHidden('#photo'));
      assert.ok(await p.isDisabled('#board button:nth-child(2)'));
      await p.click('#board button:nth-child('+(i+3)+')');
      await p.click('#go');
      if (['zoom','blur'].includes(mode)) {
        const prop = mode === 'blur' ? 'filter' : 'transform';
        const before = await p.$eval('#photo',(img,k)=>img.style[k],prop);
        assert.ok(before);
        await p.waitForFunction(([k,v])=>document.querySelector('#photo').style[k]!==v,[prop,before]);
        await p.keyboard.press('2');
        const frozen = await p.$eval('#photo',(img,k)=>img.style[k],prop);
        await p.waitForTimeout(250);
        assert.equal(await p.$eval('#photo',(img,k)=>img.style[k],prop), frozen);
        await p.click('#cancel');
        await p.click('#auto');
      }
      await p.keyboard.press('1');
      await p.click('#cancel');
      if (mode === 'panel') { await p.keyboard.press('2'); await p.click('#yes'); } else await p.click('#reveal');
    }
    await p.click('#next');
    assert.match(await p.textContent('#teams'),/6匙/);
    assert.match(await p.textContent('#champion'),/チーム2/);
    assert.ok(await p.isVisible('#champion'));
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await p.click('#next');
    assert.ok(await p.isVisible('#board'));
    assert.deepEqual(errors,[]);
    console.log('PASS panel, blur, zoom, full, lockout, score, replay');
  } finally { await browser.close(); }
})();
