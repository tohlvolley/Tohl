const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
  for(const game of ['wado','goigo']){
   const context=await browser.newContext({viewport:{width:390,height:844}});
   const page=await context.newPage(),errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   const settings=game==='wado'?{seconds:15,count:25,prepareSeconds:3}:{size:7};
   await page.route('**/api/rooms',route=>route.fulfill({json:{roomId:'00000000-0000-0000-0000-000000000001',seatToken:'a'.repeat(64)}}));
   await page.routeWebSocket(/\/api\/rooms\/.*\/socket/,ws=>ws.send(JSON.stringify({type:'state',game,revision:0,match:0,serverNow:Date.now(),seat:0,settings,seats:[{name:'テスト',ready:false,online:true},null],phase:'waiting',questions:[],solved:[],player:0,result:null,votes:[false,false],snapshot:null})));
   await page.goto('http://127.0.0.1:8018/'+(game==='wado'?'wado-online.html':'skeleton-online.html'));
   await page.fill('#endpoint','http://127.0.0.1:8787');
   await page.fill('#nickname','テスト');
   await page.click('#connect-button');
   await page.waitForSelector('#room-panel[open]');
   assert((await page.textContent('#seats')).includes('参加待ち'));
   assert(await page.locator('#room-close').isHidden());
   assert(await page.locator('#room-leave').isVisible());
   await page.locator('#room-leave').click();
   await page.waitForURL('http://127.0.0.1:8018/');
   assert(await page.locator('.game-grid').isVisible());
   assert.deepEqual(errors,[]);
   await context.close();
  }
  console.log('PASS both online waiting rooms exit to game selection with no opponent, including mobile modal navigation');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exit(1);});
