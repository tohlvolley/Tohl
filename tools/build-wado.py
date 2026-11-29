#!/usr/bin/env python3
"""Build dictionary-unique, all-Joyo four-compound puzzles from JMdict."""
import argparse,json,random,hashlib,itertools
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('source');p.add_argument('--output',default='assets/wado/questions.json');a=p.parse_args();raw=Path(a.source).read_bytes();source=json.loads(raw);joyo={line.split('\t')[0] for line in Path('assets/kanji/joyo-2010.tsv').read_text().splitlines() if line and not line.startswith('#')};words=set();quality={};refs={}
for entry in source['words']:
 modern=any(not set(s.get('misc',[]))&{'arch','obs','rare','obsc','abbr'} and 'n-pr' not in s.get('partOfSpeech',[]) for s in entry['sense'])
 for k in entry['kanji']:
  w=k['text']
  if len(w)!=2 or not set(w)<=joyo:continue
  words.add(w);refs.setdefault(w,[]).append(entry['id'])
  if modern and not set(k['tags'])&{'ateji','ik','iK','oK','sK','rK','io'}:quality[w]=max(quality.get(w,0),2 if k['common'] else 1)
left={c:set() for c in joyo};right={c:set() for c in joyo};incoming={c:[] for c in joyo};outgoing={c:[] for c in joyo}
for w in words:left[w[0]].add(w[1]);right[w[1]].add(w[0])
for w in quality:incoming[w[1]].append(w[0]);outgoing[w[0]].append(w[1])
rng=random.Random(20261129);pools={k:[] for k in ['easy','medium','hard']};seen=set()
for answer in sorted(joyo):
 ins=sorted(incoming[answer]);outs=sorted(outgoing[answer]);
 if len(ins)<2 or len(outs)<2:continue
 # Favor ordinary clues, then retain a bounded set per answer for diversity.
 ins=sorted(ins,key=lambda c:(-quality[c+answer],c))[:35];outs=sorted(outs,key=lambda c:(-quality[answer+c],c))[:35];kept={k:0 for k in pools}
 for attempt in range(650):
  top,l=rng.sample(ins,2);r,bottom=rng.sample(outs,2)
  if len({top,l,r,bottom,answer})<5:continue
  clue=(tuple(sorted((top,l))),tuple(sorted((r,bottom))))
  if clue in seen:continue
  candidates=left[top]&left[l]&right[r]&right[bottom]
  if candidates!={answer}:continue
  compounds=[top+answer,l+answer,answer+r,answer+bottom];common=sum(quality[w]==2 for w in compounds)
  difficulty='easy' if common==4 else 'medium' if common==3 else 'hard'
  if common<2 or kept[difficulty]>=7:continue
  seen.add(clue);kept[difficulty]+=1;pools[difficulty].append({'answer':answer,'top':top,'left':l,'right':r,'bottom':bottom,'difficulty':difficulty,'words':compounds})
print('candidate pools', {k:len(v) for k,v in pools.items()})
chosen=[]
for difficulty,count in [('easy',334),('medium',333),('hard',333)]:
 # Round robin centers so the database does not consist of hundreds of variants of one answer.
 groups={}
 for q in pools[difficulty]:groups.setdefault(q['answer'],[]).append(q)
 for group in groups.values():rng.shuffle(group)
 keys=list(groups);rng.shuffle(keys);selected=[]
 while len(selected)<count:
  progressed=False
  for key in keys:
   if groups[key]:selected.append(groups[key].pop());progressed=True
   if len(selected)==count:break
  if not progressed:raise ValueError('not enough '+difficulty)
 chosen+=selected
for i,q in enumerate(chosen):q['id']='wado-'+str(i+1).zfill(4)
used=sorted({w for q in chosen for w in q['words']});out={'format':'wado-questions','version':1,'dictionary':'JMdict / EDRDG','dictionaryDate':source['dictDate'],'source':'https://github.com/scriptin/jmdict-simplified/releases/tag/3.6.2%2B20261102210542','sourceSha256':hashlib.sha256(raw).hexdigest(),'license':'https://www.edrdg.org/edrdg/licence.html','joyoCount':len(joyo),'uniquenessWordCount':len(words),'questionCount':len(chosen),'questions':chosen}
Path(a.output).write_text(json.dumps(out,ensure_ascii=False,separators=(',',':'))+'\n')
Path('assets/wado/two-kanji-words.json').write_text(json.dumps({'dictionary':out['dictionary'],'dictionaryDate':out['dictionaryDate'],'words':sorted(words)},ensure_ascii=False,separators=(',',':'))+'\n')
print('wrote',len(chosen),'questions;',len({q['answer'] for q in chosen}),'distinct answers;',len(used),'clue words')
