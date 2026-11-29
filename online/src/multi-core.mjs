import * as Wado from './room-core.mjs';
import Engine from '../../skeleton-engine.js';
import dictionary from '../../assets/skeleton/dictionary.json' with {type:'json'};
const words=new Set(dictionary.words);
export const name=Wado.name;
export const nextAlarm=room=>room.game==='goigo'?room.expiresAt:Wado.nextAlarm(room);
export const advance=(room,now)=>room.game==='goigo'?false:Wado.advance(room,now);
function sizeSettings(raw={}){const size=raw.size??7;if(![5,7].includes(size))throw Error('盤面は5×5か7×7を選んでください。');return {size};}
export function createRoom(host,hash,options,now,kind='wado'){
 if(!['wado','goigo'].includes(kind))throw Error('ゲームを確認してください。');
 const room=Wado.createRoom(host,hash,kind==='goigo'?{}:options,now);room.game=kind;
 if(kind==='goigo'){room.settings=sizeSettings(options);room.snapshot=null;}
 return room;
}
export function begin(room,bank,now,random){if(room.game!=='goigo')return Wado.begin(room,bank,now,random);room.match=(room.match||0)+1;room.snapshot=new Engine.Game({size:room.settings.size,random}).snapshot();room.phase='playing';room.player=0;room.votes=[false,false];room.result=null;room.seats.forEach(s=>s.ready=false);room.revision++;}
export function publicState(room,seat,online,now){const state=Wado.publicState(room,seat,online,now);return {...state,game:room.game||'wado',...(room.game==='goigo'?{snapshot:room.snapshot}:{} )};}
export async function apply(room,seat,message,context={}){
 if(room.game!=='goigo')return Wado.apply(room,seat,message,context);
 const {online=[true,true]}=context;if(!room.seats[seat])throw Error('参加者を確認できません。');
 if(message.type==='ready'){if(room.phase!=='waiting')throw Error('対局は開始済みです。');room.seats[seat].ready=message.ready===true;if(room.seats.every((s,i)=>s&&s.ready&&online[i]))begin(room);}
 else if(message.type==='settings'){if(seat!==0||!['waiting','finished'].includes(room.phase))throw Error('設定を変更できません。');room.settings=sizeSettings(message.settings);room.seats.forEach(s=>{if(s)s.ready=false;});room.votes=[false,false];}
 else if(message.type==='rematch'){if(room.phase!=='finished')throw Error('対局終了後に再戦できます。');room.votes[seat]=message.ready!==false;if(room.votes.every(Boolean)&&online.every(Boolean))begin(room);}
 else {
  if(room.phase!=='playing')throw Error('対局中ではありません。');const g=Engine.Game.restore(room.snapshot);if(!g)throw Error('盤面を復元できません。');if(g.player!==seat)throw Error('相手の手番です。');
  if(message.type==='place'){const r=g.place(message.cell,message.base);if(!r.ok)throw Error(r.message);if(!g.canClaimConnection())g.pass();}
  else if(message.type==='pass'){if(!g.pass().ok)throw Error('いまは交代できません。');}
  else if(message.type==='judge'){
   if(!Array.isArray(message.selected)||message.selected.length>49||new Set(message.selected).size!==message.selected.length||message.selected.some(i=>!Number.isInteger(i)||!g.board[i]))throw Error('使用するマスを確認してください。');
   if(!Engine.validWild(message.wild))throw Error('中央★のひらがなを1文字指定してください。');
   if(!g.startClaim().ok)throw Error('文字を置いた直後に判定してください。');for(const i of message.selected)g.toggle(i);g.setWild(message.wild);
   const judged=await g.judge(async queries=>Object.fromEntries(queries.map(word=>[word,words.has(word)])));if(!judged.ok)throw Error(judged.message||'判定できませんでした。');
  }else throw Error('対応していない操作です。');
  room.snapshot=g.snapshot();room.player=g.player;if(g.phase==='finished'){room.phase='finished';room.result=g.result;}
 }
 room.revision++;
}
