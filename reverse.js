'use strict';
const $ = id => document.getElementById(id);
const action = $('action'), form = document.querySelector('form');
const duration = 12000, limit = 15000;
let words, characters, deck, strokes, started, points, total, hits, frame;
let phase = 'loading';

async function load(url) {
  const response = await fetch(url);
  if (!response.ok) throw Error(url);
  return response.json();
}

function board(word) {
  $('board').replaceChildren();
  const ns = 'http://www.w3.org/2000/svg';
  strokes = [...word].map(char => {
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 109 109');
    $('board').append(svg);
    return characters[char].paths.slice().reverse().map(d => {
      const path = document.createElementNS(ns, 'path');
      path.setAttribute('d', d);
      path.setAttribute('pathLength', '1');
      path.setAttribute('stroke-dasharray', '1 1');
      svg.append(path);
      return path;
    });
  });
}

function draw(fraction) {
  for (const paths of strokes) {
    const position = fraction * paths.length;
    paths.forEach((path, i) => {
      const part = Math.max(0, Math.min(1, position - i));
      path.style.visibility = part ? 'visible' : 'hidden';
      // Reveal each path from its endpoint back to its starting point.
      path.style.strokeDashoffset = part - 1;
    });
  }
}

function tick() {
  const elapsed = Math.max(0, performance.now() - started);
  const remaining = Math.max(0, 1 - elapsed / limit);
  draw(Math.min(1, elapsed / duration));
  $('meter').style.transform = 'scaleX(' + remaining + ')';
  points = Math.ceil(1000 * remaining);
  $('status').textContent = '残り ' + (remaining * 15).toFixed(1) + ' 秒　' + points + ' 点';
  if (!remaining) return finish('時間切れ');
  frame = requestAnimationFrame(tick);
}

function question() {
  if (!deck?.length) {
    const pool = Object.keys(words);
    deck = Array.from({length:10}, () => pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    total = hits = 0;
    $('score').textContent = '0 点';
  }
  phase = 'drawing';
  $('help').hidden = false;
  board(deck[0]);
  $('round').textContent = '第 ' + (11 - deck.length) + ' 問 ／ 10';
  action.textContent = '早押し！';
  action.className = 'live';
  $('help').textContent = 'ボタンかスペースキーでストップ';
  started = performance.now();
  tick();
}

function buzz() {
  if (phase !== 'drawing') return;
  cancelAnimationFrame(frame);
  if (performance.now() - started >= limit) return finish('時間切れ');
  phase = 'answer';
  action.hidden = $('help').hidden = true;
  $('status').textContent = 'ストップ！　正解で ' + points + ' 点';
  form.hidden = false;
  $('answer').value = '';
  $('answer').focus();
}

function finish(reason) {
  const word = deck.shift();
  const correct = !reason;
  if (correct) {
    total += points;
    hits++;
  }
  phase = 'result';
  draw(1);
  $('score').textContent = total + ' 点';
  $('status').textContent = (correct ? '正解！ ＋' + points + ' 点' : reason) +
    '\n' + word + '（' + words[word] + '）';
  form.hidden = true;
  action.className = '';
  action.hidden = false;
  action.textContent = deck.length ? '次の問題へ' : 'もう一度遊ぶ';
  $('help').hidden = !!deck.length;
  if (!deck.length) $('help').textContent = '最終結果　' + hits + ' / 10 問正解　合計 ' + total + ' 点';
}

const alternateReadings = {
  七転八起: ['ななころびやおき'],
  七転八倒: ['しってんばっとう'],
  十中八九: ['じゅっちゅうはっく'],
  百鬼夜行: ['ひゃっきやぎょう'],
  一日千秋: ['いちにちせんしゅう'],
  大安吉日: ['たいあんきつじつ'],
  安心立命: ['あんじんりゅうみょう'],
  山川草木: ['さんせんそうぼく'],
  異国情緒: ['いこくじょうしょ'],
  共存共栄: ['きょうそんきょうえい']
};

form.onsubmit = event => {
  event.preventDefault();
  const answer = $('answer').value.normalize('NFKC').replace(/\s/g, '')
    .replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 96));
  if (phase !== 'answer' || !answer) return;
  const word = deck[0];
  const accepted = [word, words[word], ...(alternateReadings[word] || [])];
  finish(accepted.includes(answer) ? '' : '不正解');
};
$('pass').onclick = () => finish('降参');
action.onclick = () => phase === 'drawing' ? buzz() : question();
document.addEventListener('keydown', event => {
  if (event.code === 'Space' && phase === 'drawing' && !event.isComposing) {
    event.preventDefault();
    if (!event.repeat) buzz();
  }
});

Promise.all([load('reverse.json?v=260'), load('assets/kanji/strokes.json')]).then(([data, ink]) => {
  words = data;
  characters = ink.characters;
  board('逆筆四字');
  draw(1);
  $('status').textContent = '制限時間 15 秒 ／ 1問 最大 1,000 点';
  phase = 'ready';
  action.disabled = false;
}).catch(() => {
  $('status').textContent = '読み込みに失敗しました。再読み込みしてください。';
});
