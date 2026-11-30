(function(root){'use strict';
function shuffle(items,random){const out=[...items];for(let i=out.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[out[i],out[j]]=[out[j],out[i]];}return out;}
function select(bank,random=Math.random,total=25){
 const used=new Set(),chosen=[];let advancedChosen=0;const advancedLimit=Math.round(total/10);
 for(const [level,count] of [['easy',Math.ceil(total/3)],['medium',Math.floor((total+1)/3)],['hard',Math.floor(total/3)]]){
  if(!count)continue;
  const candidates=shuffle(bank.filter(q=>q.difficulty===level),random);
  const secondaryTarget=level==='hard'?Math.ceil(count/2):level==='medium'?Math.floor(count/4):Math.floor(count/10);
  let added=0,secondaryAdded=0;
  function take(predicate,limit){let taken=0;for(const q of candidates){if(taken>=limit||added>=count)break;if(used.has(q.answer)||!predicate(q)||q.familiarity==='advanced'&&advancedChosen>=advancedLimit)continue;if(q.familiarity==='advanced')advancedChosen++;if(q.learningStage==='secondary')secondaryAdded++;used.add(q.answer);chosen.push(q);taken++;added++;}}
  // Preserve familiar words, while giving later-taught Joyo central characters a fair share.
  if(level==='hard')take(q=>q.familiarity==='advanced',advancedLimit);
  take(q=>q.learningStage==='secondary',Math.max(0,secondaryTarget-secondaryAdded));
  take(q=>q.learningStage!=='secondary',count-added);
  take(()=>true,count-added);
  if(added<count)throw Error('問題集の種類が不足しています。');
 }
 return shuffle(chosen,random);
}
const api={select};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.WadoSelection=api;
})(typeof window!=='undefined'?window:globalThis);
