#!/usr/bin/env python3
"""Build 3,000 familiar, dictionary-unique, all-Joyo four-compound puzzles.
Generation dependency: wordfreq==3.1.1 (not needed by the games).
"""
import argparse
import hashlib
import itertools
import json
import math
import random
from pathlib import Path
import wordfreq

parser=argparse.ArgumentParser()
parser.add_argument('source')
parser.add_argument('--output',default='assets/wado/questions.json')
args=parser.parse_args()
raw=Path(args.source).read_bytes()
source=json.loads(raw)
joyo={line.split('\t')[0] for line in Path('assets/kanji/joyo-2010.tsv').read_text().splitlines() if line and not line.startswith('#')}
primary=set(json.loads(Path('assets/kanji/learning-stages.json').read_text())['primary'])
frequencies=wordfreq.get_frequency_dict('ja',wordlist='large')
def zipf(word):
    value=frequencies.get(word,0)
    return round(math.log10(value)+9,2) if value else 0

words=set()
common=set()
extended=set()
for entry in source['words']:
    # A clue must have a common written form and at least one modern, general sense.
    modern=any(not set(s.get('misc',[]))&{'arch','obs','rare','obsc','abbr'} and not s.get('field') and 'n-pr' not in s.get('partOfSpeech',[]) for s in entry['sense'])
    for form in entry['kanji']:
        word=form['text']
        if len(word)!=2 or not set(word)<=joyo:
            continue
        words.add(word)  # Keep ALL dictionary words for uniqueness, including rarities.
        if modern and not set(form['tags'])&{'ateji','ik','iK','oK','sK','rK','io'}:
            if zipf(word)>=2.5:
                extended.add(word)
            if form['common'] and zipf(word)>=3.5:
                common.add(word)

left={c:set() for c in joyo}
right={c:set() for c in joyo}
incoming={c:[] for c in joyo}
outgoing={c:[] for c in joyo}
for word in sorted(words):
    left[word[0]].add(word[1])
    right[word[1]].add(word[0])
for word in sorted(extended):
    incoming[word[1]].append(word[0])
    outgoing[word[0]].append(word[1])

rng=random.Random(20261130)
pools={level:[] for level in ['easy','medium','hard','advanced']}
seen=set()
for answer in sorted(joyo):
    ins=sorted([c for c in incoming[answer] if answer not in primary or c+answer in common],key=lambda c:(-(c+answer in common),-zipf(c+answer),c))[:30]
    outs=sorted([c for c in outgoing[answer] if answer not in primary or answer+c in common],key=lambda c:(-(answer+c in common),-zipf(answer+c),c))[:30]
    if len(ins)<2 or len(outs)<2:
        continue
    before=list(itertools.combinations(ins,2))
    after=list(itertools.combinations(outs,2))
    rng.shuffle(before)
    rng.shuffle(after)
    kept={level:[] for level in pools}
    for top,l in before:
        for r,bottom in after:
            if len({top,l,r,bottom,answer})<5:
                continue
            clue=(tuple(sorted((top,l))),tuple(sorted((r,bottom))))
            if clue in seen or left[top]&left[l]&right[r]&right[bottom]!={answer}:
                continue
            compounds=[top+answer,l+answer,answer+r,answer+bottom]
            scores=[zipf(word) for word in compounds]
            minimum=min(scores)
            standard=all(word in common for word in compounds)
            if not standard and (answer in primary or sum(word in common for word in compounds)<2):
                continue
            level=('easy' if minimum>=4.15 else 'medium' if minimum>=3.8 else 'hard') if standard else 'advanced'
            seen.add(clue)
            kept[level].append({'answer':answer,'top':top,'left':l,'right':r,'bottom':bottom,'difficulty':'hard' if level=='advanced' else level,'familiarity':'advanced' if level=='advanced' else 'standard','words':compounds,'wordFrequencies':scores})
    for level,questions in kept.items():
        # Keep the most familiar combinations for each central character.
        questions.sort(key=lambda q:sum(q['wordFrequencies']),reverse=True)
        pools[level].extend(questions[:40])

print('candidate pools',{level:len(qs) for level,qs in pools.items()},flush=True)
chosen=[]
for level,target in [('easy',1000),('medium',1000),('hard',700),('advanced',300)]:
    groups={}
    for question in pools[level]:
        groups.setdefault(question['answer'],[]).append(question)
    # Round robin central characters before taking additional variants of any one.
    keys=list(groups)
    rng.shuffle(keys)
    selected=[]
    while len(selected)<target:
        progressed=False
        for key in keys:
            if groups[key]:
                selected.append(groups[key].pop(0))
                progressed=True
            if len(selected)==target:
                break
        if not progressed:
            raise ValueError('Not enough familiar questions for '+level)
    chosen.extend(selected)
for i,question in enumerate(chosen):
    question['learningStage']='primary' if question['answer'] in primary else 'secondary'
    question['id']='wado-'+str(i+1).zfill(4)
output={'format':'wado-questions','version':2,'dictionary':'JMdict / EDRDG','dictionaryDate':source['dictDate'],'source':'https://github.com/scriptin/jmdict-simplified/releases/tag/3.6.2%2B20261102210542','sourceSha256':hashlib.sha256(raw).hexdigest(),'license':'https://www.edrdg.org/edrdg/licence.html','frequencySource':'wordfreq 3.1.1 / Japanese large wordlist','frequencyLicense':'https://creativecommons.org/licenses/by-sa/4.0/','frequencyMinZipf':3.5,'joyoCount':len(joyo),'uniquenessWordCount':len(words),'questionCount':len(chosen),'questions':chosen}
output['frequencyMinZipf']=2.5
output['standardMinZipf']=3.5
output['advancedQuestionCount']=sum(q['familiarity']=='advanced' for q in chosen)
output['advancedMinZipf']=2.5
output['learningStageSource']='assets/kanji/learning-stages.json'
output['secondaryQuestionCount']=sum(q['learningStage']=='secondary' for q in chosen)
Path(args.output).write_text(json.dumps(output,ensure_ascii=False,separators=(',',':'))+'\n')
Path('assets/wado/two-kanji-words.json').write_text(json.dumps({'dictionary':output['dictionary'],'dictionaryDate':output['dictionaryDate'],'words':sorted(words)},ensure_ascii=False,separators=(',',':'))+'\n')
print('wrote',len(chosen),'questions;',len({q['answer'] for q in chosen}),'different answers')
