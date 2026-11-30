(()=>{'use strict';let ctx,enabled=true,timer,step=0;try{enabled=localStorage.getItem('puzzle-audio')!=='off';}catch{}
const battle=document.body.dataset.music==='battle';let nextTick=0,noiseBuffer,effectUntil=0;
const melody=[60,64,67,71,69,67,64,62,60,64,69,72,71,67,64,62];
function tone(note,duration=.18,volume=.08,at,type='sine',cutoff=0){if(!ctx||ctx.state!=='running'||!enabled||document.hidden)return;const o=ctx.createOscillator(),g=ctx.createGain(),now=at??ctx.currentTime;o.type=type;o.frequency.value=440*2**((note-69)/12);g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(volume,now+.015);g.gain.exponentialRampToValueAtTime(.0001,now+duration);if(cutoff){const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=cutoff;o.connect(filter).connect(g);}else o.connect(g);g.connect(ctx.destination);o.start(now);o.stop(now+duration+.02);}
// Original minor-key battle loop: 144 BPM, four-bar harmonic progression.
const chords=[[45,52,57,60,64],[41,48,53,57,60],[38,45,50,53,57],[40,47,52,56,59]];
function kick(at){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(135,at);o.frequency.exponentialRampToValueAtTime(42,at+.14);g.gain.setValueAtTime(.09,at);g.gain.exponentialRampToValueAtTime(.0001,at+.2);o.connect(g).connect(ctx.destination);o.start(at);o.stop(at+.21);}
function noise(at,snare){if(!noiseBuffer){noiseBuffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.2),ctx.sampleRate);const data=noiseBuffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;}const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();source.buffer=noiseBuffer;filter.type='highpass';filter.frequency.value=snare?1600:7000;const duration=snare ? .13 : .035;gain.gain.setValueAtTime(snare ? .026 : .012,at);gain.gain.exponentialRampToValueAtTime(.0001,at+duration);source.connect(filter).connect(gain).connect(ctx.destination);source.start(at);source.stop(at+duration);}
function battleStep(at){const beat=step%16,bar=Math.floor(step/16),chord=chords[bar%4];
 // Driving bass, offbeat arpeggio, kick/snare and quiet sixteenth-note hats.
 if(beat%2===0)tone(chord[beat===6||beat===14?1:0],.13,.045,at,'sawtooth',650);
 if([0,6,8,14].includes(beat))kick(at);
 if(beat===4||beat===12){noise(at,true);tone(38,.075,.018,at,'triangle');}
 noise(at,false);
 if(beat%2===1)tone(chord[2+([0,2,1,2][Math.floor(beat/2)%4])]+12,.12,.022,at,'triangle');
 // A rising answer phrase in the second half of the loop adds momentum.
 const phrase=bar%8<4?[0,2,1,2,0,1,2,1]:[2,1,2,3,2,3,4,3];
 if(beat%2===0)tone(chord[Math.min(4,phrase[beat/2])]+24,.18,.018,at,'triangle');
 if(beat===0)for(const note of chord.slice(2))tone(note,.65,.007,at,'sine');
 step++;
}
function scheduleBattle(){if(!ctx||ctx.state!=='running'||!enabled||document.hidden)return;const now=ctx.currentTime;if(now<effectUntil)return;if(nextTick<now)nextTick=now+.03;while(nextTick<now+.12){battleStep(nextTick);nextTick+=60/144/4;}}
function unlock(){if(!enabled)return;try{ctx??=new(window.AudioContext||window.webkitAudioContext)();ctx.resume().catch(()=>{});if(!timer)timer=battle?setInterval(scheduleBattle,25):setInterval(()=>{tone(melody[step%melody.length],.55,.025);if(step%4===0)tone(36+(step%8===0?0:5),1,.018);step++;},420);}catch{}}
function label(){for(const b of document.querySelectorAll('[data-game-audio]')){b.textContent=enabled?'音：ON':'音：OFF';b.setAttribute('aria-pressed',String(enabled));}}
function cue(notes){if(!enabled||document.hidden)return;unlock();if(!ctx||ctx.state!=='running')return;const now=ctx.currentTime+.015;for(const [note,delay,duration,volume=.09]of notes)tone(note,duration,volume,now+delay,'triangle');effectUntil=Math.max(effectUntil,now+Math.max(...notes.map(n=>n[1]+n[2]))+.08);}
window.GameAudio={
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
