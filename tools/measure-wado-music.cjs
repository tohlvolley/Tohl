// Render the actual Web Audio instruments and measure all tracks with FFmpeg EBU R128.
// Requires Playwright, Chromium, FFmpeg and the repository served on port 8018.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),base=process.env.MUSIC_TEST_URL||'http://127.0.0.1:8018',raw=process.argv.includes('--raw');
const probe=`
window.renderMusicForMeasurement=async(mode,seconds,raw)=>{
 const offline=new OfflineAudioContext(2,Math.round(seconds*44100),44100);
 ctx=new Proxy(offline,{get(target,key){if(key==='state')return 'running';const value=Reflect.get(target,key,target);return typeof value==='function'?value.bind(target):value;}});
 enabled=true;step=0;noiseBuffer=null;
 battleGain=ctx.createGain();lobbyGain=ctx.createGain();effectsGain=ctx.createGain();lobbyTrackGain=ctx.createGain();resultGain=ctx.createGain();
 for(const bus of[battleGain,lobbyGain,effectsGain])bus.connect(ctx.destination);
 lobbyTrackGain.connect(lobbyGain);resultGain.connect(lobbyGain);
 if(!raw){battleGain.gain.value=MUSIC_LEVELS.battle;lobbyTrackGain.gain.value=MUSIC_LEVELS.lobby;resultGain.gain.value=MUSIC_LEVELS.result;}
 if(mode==='lobby'){
  const response=await fetch('assets/audio/wado-lobby-reset.mp3');
  const buffer=await ctx.decodeAudioData(await response.arrayBuffer());
  const source=ctx.createBufferSource();source.buffer=buffer;source.loop=true;source.loopEnd=Math.min(buffer.duration,128*60/126);source.connect(lobbyTrackGain);source.start();
 }else{const delta=mode==='battle'?60/144/4:60/100/2;for(let at=0;at<seconds;at+=delta)(mode==='battle'?battleStep:resultStep)(at);}
 const audio=await offline.startRendering(),samples=audio.length,bytes=new Uint8Array(44+samples*4),view=new DataView(bytes.buffer);
 const string=(offset,text)=>{for(let i=0;i<text.length;i++)view.setUint8(offset+i,text.charCodeAt(i));};
 string(0,'RIFF');view.setUint32(4,bytes.length-8,true);string(8,'WAVE');string(12,'fmt ');view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,2,true);view.setUint32(24,44100,true);view.setUint32(28,44100*4,true);view.setUint16(32,4,true);view.setUint16(34,16,true);string(36,'data');view.setUint32(40,samples*4,true);
 for(let channel=0;channel<2;channel++){const data=audio.getChannelData(channel);for(let i=0;i<samples;i++)view.setInt16(44+i*4+channel*2,Math.round(Math.max(-1,Math.min(1,data[i]))*32767),true);}
 let binary='';for(let i=0;i<bytes.length;i+=32768)binary+=String.fromCharCode(...bytes.subarray(i,i+32768));return btoa(binary);
};
`;
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'wado-levels-'));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
  const report={};
  for(const [mode,seconds]of[['lobby',128*60/126],['battle',64*60/144],['result',32*60/100]]){
   const page=await browser.newPage();await page.route('**/music-measure.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><body data-music="battle"><header></header></body>'}));await page.goto(base+'/music-measure.html');
   const source=fs.readFileSync(path.join(root,'puzzle-audio.js'),'utf8').replace('window.GameAudio={',probe+'\nwindow.GameAudio={');await page.evaluate(source);
   const encoded=await page.evaluate(async({mode,seconds,raw})=>renderMusicForMeasurement(mode,seconds,raw),{mode,seconds,raw});
   const file=path.join(dir,mode+'.wav');fs.writeFileSync(file,Buffer.from(encoded,'base64'));
   const measured=spawnSync('ffmpeg',['-hide_banner','-i',file,'-af','loudnorm=I=-26:TP=-3:LRA=11:print_format=json','-f','null','-'],{encoding:'utf8'});
   if(measured.status!==0)throw Error(measured.stderr);
   const data=JSON.parse(measured.stderr.match(/\{[\s\S]*\}/)[0]);
   report[mode]={seconds,integratedLUFS:Number(data.input_i),truePeakDBTP:Number(data.input_tp),gainForMinus26LUFS:Number((10**((-26-Number(data.input_i))/20)).toFixed(5))};
   console.log(mode,JSON.stringify(report[mode]));
   await page.close();
  }
  fs.writeFileSync(path.join(dir,'measurements.json'),JSON.stringify(report,null,2)+'\n');console.log('Measurements:',dir);if(!raw){const levels=Object.values(report).map(r=>r.integratedLUFS);if(levels.some(value=>Math.abs(value+26)>.3))throw Error('Music does not meet the -26 LUFS target');if(Math.max(...levels)-Math.min(...levels)>.5)throw Error('Music loudness differs by more than 0.5 LU');if(Object.values(report).some(r=>r.truePeakDBTP>-6))throw Error('Music peak lacks headroom');}
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
