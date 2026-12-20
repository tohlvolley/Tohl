const assert = require('node:assert/strict');
const {chromium} = require('playwright');
(async () => {
  const b = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium'});
  try {
    const [host,a,g] = await Promise.all([1,2,3].map(() => b.newPage({viewport:{width:390,height:820}})));
    for (const p of [host,a,g]) {
      p.setDefaultTimeout(4000);
      p.on('pageerror',console.error);
    }
    await host.goto('http://127.0.0.1:8018/panel.html');
    await host.selectOption('#count','2');
    await host.selectOption('#speed','0');
    await host.setInputFiles('#files',{name:'test.svg',mimeType:'image/svg+xml',
      buffer:Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="400" height="300" fill="red"/></svg>')});
    await host.click('summary');
    await host.fill('#server','http://127.0.0.1:8787');
    await host.click('#create');
    const links = host.locator('#links input');
    await a.goto(await links.nth(0).inputValue());
    await g.goto(await links.nth(1).inputValue());
    await host.click('#start');
    await host.click('#go');
    await host.click('#mask button');
    await a.waitForFunction(()=> document.querySelector('#screen').naturalWidth === 960);
    await a.waitForFunction(()=>!document.querySelector('#push').disabled);
    await g.waitForFunction(()=>!document.querySelector('#push').disabled);
    await Promise.all([a,g].map(p=>p.evaluate(()=>document.querySelector('#push').click())));
    await host.waitForSelector('#no');
    const first = await host.textContent('#status');
    const [winner,other] = first.includes('1') ? [a,g] : [g,a];
    await host.click('#no');
    await other.waitForFunction(()=>!document.querySelector('#push').disabled);
    assert.ok(await winner.isDisabled('#push'));
    await other.reload();
    await other.click('#push');
    await host.click('#yes');
    await winner.waitForFunction(()=>document.querySelector('#scores').textContent.includes('1点'));
    await host.click('#next');
    await other.waitForFunction(()=>document.querySelector('#info').textContent.includes('優勝'));
    console.log('PASS simultaneous buzz, exclusion, reconnect, score and winner');
  } finally {await b.close();}
})();
