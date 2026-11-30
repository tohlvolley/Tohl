(()=>{'use strict';let ctx,enabled=true,timer,step=0;try{enabled=localStorage.getItem('puzzle-audio')!=='off';}catch{}
const battle=document.body.dataset.music==='battle';let nextTick=0,noiseBuffer,musicMode='lobby',battleGain,lobbyGain,effectsGain,lobbyTrackGain,resultGain,lobbySource,lobbyLoad;
// Static EBU R128 calibration: all Wado music targets -26 LUFS, without ducking.
const MUSIC_LEVELS={lobby:.32434,battle:2.89068,result:6.80769};
const melody=[60,64,67,71,69,67,64,62,60,64,69,72,71,67,64,62];
function tone(note,duration=.18,volume=.08,at,type='sine',cutoff=0,bus=effectsGain){if(!ctx||ctx.state!=='running'||!enabled||document.hidden)return;const o=ctx.createOscillator(),g=ctx.createGain(),now=at??ctx.currentTime;g.gain.value=0;o.type=type;o.frequency.value=440*2**((note-69)/12);g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(volume,now+.015);g.gain.exponentialRampToValueAtTime(.0001,now+duration);if(cutoff){const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=cutoff;o.connect(filter).connect(g);}else o.connect(g);g.connect(bus||ctx.destination);o.start(now);o.stop(now+duration+.02);}
// Original minor-key battle loop: 144 BPM, four-bar harmonic progression.
const chords=[[45,52,57,60,64],[41,48,53,57,60],[38,45,50,53,57],[40,47,52,56,59]];
function kick(at,bus=battleGain,volume=.09){const o=ctx.createOscillator(),g=ctx.createGain();g.gain.value=0;o.frequency.setValueAtTime(135,at);o.frequency.exponentialRampToValueAtTime(42,at+.14);g.gain.setValueAtTime(volume,at);g.gain.exponentialRampToValueAtTime(.0001,at+.2);o.connect(g).connect(bus);o.start(at);o.stop(at+.21);}
function noise(at,snare,bus=battleGain,volume=snare ? .026 : .012){if(!noiseBuffer){noiseBuffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.2),ctx.sampleRate);const data=noiseBuffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;}const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();gain.gain.value=0;source.buffer=noiseBuffer;filter.type='highpass';filter.frequency.value=snare?1600:7000;const duration=snare ? .13 : .035;gain.gain.setValueAtTime(volume,at);gain.gain.exponentialRampToValueAtTime(.0001,at+duration);source.connect(filter).connect(gain).connect(bus);source.start(at);source.stop(at+duration);}
function battleStep(at){const beat=step%16,bar=Math.floor(step/16),chord=chords[bar%4];
 // Driving bass, offbeat arpeggio, kick/snare and quiet sixteenth-note hats.
 if(beat%2===0)tone(chord[beat===6||beat===14?1:0],.13,.045,at,'sawtooth',650,battleGain);
 if([0,6,8,14].includes(beat))kick(at);
 if(beat===4||beat===12){noise(at,true);tone(38,.075,.018,at,'triangle',0,battleGain);}
 noise(at,false);
 if(beat%2===1)tone(chord[2+([0,2,1,2][Math.floor(beat/2)%4])]+12,.12,.022,at,'triangle',0,battleGain);
 // A rising answer phrase in the second half of the loop adds momentum.
 const phrase=bar%8<4?[0,2,1,2,0,1,2,1]:[2,1,2,3,2,3,4,3];
 if(beat%2===0)tone(chord[Math.min(4,phrase[beat/2])]+24,.18,.018,at,'triangle',0,battleGain);
 if(beat===0)for(const note of chord.slice(2))tone(note,.65,.007,at,'sine',0,battleGain);
 step++;
}
// A warm major/add9 loop for results (100 BPM).
const resultChords=[[48,55,59,62,64],[43,50,57,59,62],[45,52,55,60,64],[41,48,55,57,64]];
function resultStep(at){const beat=step%8,chord=resultChords[Math.floor(step/8)%4];
 if(beat%4===0){tone(chord[0],1.05,.025,at,'triangle',450,resultGain);for(const note of chord.slice(2))tone(note,1.15,.007,at,'sine',0,resultGain);}
 tone(chord[1+[0,2,1,3,0,1,2,1][beat]]+12,.28,.017,at,'triangle',2400,resultGain);
 step++;
}
// A newly composed, fully arranged stereo recording replaces the former lobby loop.
function loadLobbyTrack(){if(!battle||lobbySource||lobbyLoad)return;lobbyLoad=(async()=>{const response=await fetch('assets/audio/wado-lobby-reset.mp3?v=1');if(!response.ok)throw Error('Lobby audio unavailable');const buffer=await ctx.decodeAudioData(await response.arrayBuffer());const source=ctx.createBufferSource();source.buffer=buffer;source.loop=true;source.loopEnd=Math.min(buffer.duration,128*60/126);source.connect(lobbyTrackGain);source.start();lobbySource=source;})().catch(()=>{lobbyLoad=null;});}
function scheduleMusic(){if(!ctx||ctx.state!=='running'||!enabled||document.hidden||musicMode==='lobby')return;const now=ctx.currentTime;if(nextTick<now)nextTick=now+.03;while(nextTick<now+.12){if(musicMode==='battle')battleStep(nextTick);else resultStep(nextTick);nextTick+=musicMode==='battle'?60/144/4:60/100/2;}}
function setMusic(mode){if(!battle||!['battle','lobby','result'].includes(mode)||mode===musicMode)return;musicMode=mode;step=0;if(!ctx)return;nextTick=ctx.currentTime+.025;for(const [bus,target]of[[battleGain,mode==='battle'?MUSIC_LEVELS.battle:0],[lobbyGain,mode==='battle'?0:1],[lobbyTrackGain,mode==='lobby'?MUSIC_LEVELS.lobby:0],[resultGain,mode==='result'?MUSIC_LEVELS.result:0]]){bus.gain.cancelScheduledValues(ctx.currentTime);bus.gain.setTargetAtTime(target,ctx.currentTime,.12);}}
function unlock(){if(!enabled)return;try{if(!ctx){ctx=new(window.AudioContext||window.webkitAudioContext)();battleGain=ctx.createGain();lobbyGain=ctx.createGain();effectsGain=ctx.createGain();battleGain.gain.value=musicMode==='battle'?MUSIC_LEVELS.battle:0;lobbyGain.gain.value=musicMode==='battle'?0:1;for(const bus of[battleGain,lobbyGain,effectsGain])bus.connect(ctx.destination);lobbyTrackGain=ctx.createGain();resultGain=ctx.createGain();lobbyTrackGain.gain.value=musicMode==='lobby'?MUSIC_LEVELS.lobby:0;resultGain.gain.value=musicMode==='result'?MUSIC_LEVELS.result:0;lobbyTrackGain.connect(lobbyGain);resultGain.connect(lobbyGain);}ctx.resume().catch(()=>{});loadLobbyTrack();if(!timer)timer=battle?setInterval(scheduleMusic,25):setInterval(()=>{tone(melody[step%melody.length],.55,.025);if(step%4===0)tone(36+(step%8===0?0:5),1,.018);step++;},420);}catch{}}
function label(){for(const b of document.querySelectorAll('[data-game-audio]')){b.textContent=enabled?'音：ON':'音：OFF';b.setAttribute('aria-pressed',String(enabled));}}
function cue(notes){if(!enabled||document.hidden)return;unlock();if(!ctx||ctx.state!=='running')return;const now=ctx.currentTime+.015;for(const [note,delay,duration,volume=.09]of notes)tone(note,duration,volume,now+delay,'triangle',0,effectsGain);}
window.GameAudio={
 setMusic,
 turn(){if(!enabled)return;unlock();tone(76,.16,.09);setTimeout(()=>tone(83,.28,.07),130);},
 countdown(seconds){if(!Number.isInteger(seconds)||seconds<0||seconds>3)return;if(seconds===0)cue([[84,0,.55,.10],[91,0,.55,.045]]);else cue([[72,0,.16,.09],[84,0,.12,.025]]);},
 result(outcome){const patterns={
  win:[[72,0,.13],[76,.14,.13],[79,.28,.13],[84,.44,.65],[76,.44,.65,.04],[79,.44,.65,.04]],
  lose:[[67,0,.22],[63,.24,.22],[60,.48,.65],[48,.48,.65,.045]],
  draw:[[72,0,.2],[76,.22,.2],[72,.44,.45],[67,.44,.45,.04]]
 };if(patterns[outcome])cue(patterns[outcome]);},
 get enabled(){return enabled;}
};
addEventListener('pointerdown',unlock);addEventListener('keydown',unlock);document.addEventListener('visibilitychange',()=>{if(document.hidden)ctx?.suspend();else if(enabled)ctx?.resume().catch(()=>{});});
function setup(){const b=document.createElement('button');b.type='button';b.dataset.gameAudio='';b.onclick=()=>{enabled=!enabled;try{localStorage.setItem('puzzle-audio',enabled?'on':'off');}catch{}if(enabled)unlock();else ctx?.suspend();label();};const h=document.querySelector('header');h?.append(b);label();}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup);else setup();
})();
