'use strict';
const $ = id => document.getElementById(id);
const modes = {read:'読み上げ',panel:'画像・番号パネル', blur:'画像・ぼかし', zoom:'画像・ズームアウト', full:'画像・全体表示'};
let visible, delayLeft, delayStart, delayTimer;
const spoken = () => deck[index].mode === 'read';
const colors = ['#ff8996','#70cbff','#ffdb67','#79e4bb','#caa9ff','#ffa677'];
const deck = [], genres = [];
let chooser, animation;
const difficulty = i => i % 5 + 1;
const genre = i => genres[Math.floor(i / 5)];
const continuous = () => ['zoom','blur'].includes(deck[index].mode);

function drawBoard(root, cards, select) {
  root.replaceChildren(...cards.map(({name, used}, row) => {
    const line = document.createElement('div');
    const title = document.createElement('b');
    title.textContent = name;
    line.append(title);
    used.forEach((done, col) => {
      const tile = button(done ? '済' : (col + 1) + '匙', () => select(row * 5 + col));
      tile.disabled = done || !select;
      tile.classList.toggle('used', done);
      tile.setAttribute('aria-label', name + ' 難易度' + (col + 1));
      line.append(tile);
    });
    return line;
  }));
}

function boardData() {
  return genres.map((name,i) => ({name, used:deck.slice(i*5,i*5+5).map(card => !!card.used)}));
}

function choose(i) {
  if (phase !== 'board' || !Number.isInteger(i) || !deck[i] || deck[i].used) return;
  index = i;
  prepare();
}

function selection() {
  phase = 'board';
  winner = null;
  teams.forEach(t => t.out = false);
  render();
}

let teams, index, phase, winner, step, paused, timer, loading = false;

function button(text, click) {
  const b = document.createElement('button');
  b.textContent = text;
  b.onclick = click;
  return b;
}

function names() {
  document.querySelectorAll('#names label').forEach((label, i) => label.hidden = i >= Number($('count').value));
}
colors.forEach((color, i) => {
  const label = document.createElement('label');
  label.style.color = color;
  label.textContent = (i + 1) + ' ';
  const input = document.createElement('input');
  input.maxLength = 10;
  input.value = 'チーム' + (i + 1);
  label.append(input);
  $('names').append(label);
});
$('count').onchange = names;
names();

function list() {
  genres.length = Math.ceil(deck.length / 5);
  const missing = deck.filter(card => card.mode !== 'read' && !card.url).length;
  $('start').disabled = loading || !deck.length || !!missing;
  $('notice').textContent = missing ? '画像未設定の問題が' + missing + '問あります。' : deck.length ? genres.length + 'ジャンル・全' + deck.length + '問' : '';
  $('list').replaceChildren(...deck.map((card, i) => {
    const row = document.createElement('div');
    row.className = 'item';
    if (i % 5 === 0) {
      const n = i / 5;
      const field = document.createElement('input');
      field.className = 'genre';
      field.maxLength = 16;
      field.setAttribute('aria-label', 'ジャンル名 ' + (n+1));
      field.value = genres[n] ||= 'ジャンル' + (n+1);
      field.oninput = () => genres[n] = field.value.trim() || 'ジャンル' + (n+1);
      row.append(field,button('ジャンル削除', () => {
        if (!confirm(genre(i) + 'の5問を削除しますか？')) return;
        for (const c of deck.splice(i,5)) if (c.url) URL.revokeObjectURL(c.url);
        genres.splice(n,1);
        list();
      }));
    }
    const img = new Image();
    if (card.url) img.src = card.url;
    img.hidden = !card.url;
    img.alt = '第' + (i + 1) + '問';
    const select = document.createElement('select');
    select.setAttribute('aria-label', img.alt + 'の形式');
    for (const [key, title] of Object.entries(modes)) select.add(new Option(title, key));
    select.value = card.mode;
    select.onchange = () => { card.mode = select.value; list(); };
    const file = document.createElement('input');
    file.type = 'file';
    file.accept = 'image/*';
    file.setAttribute('aria-label',img.alt + 'の画像');
    file.onchange = () => loadImages(file,card);
    const timing = document.createElement('select');
    timing.setAttribute('aria-label',img.alt + 'の画像表示タイミング');
    timing.add(new Option('開始と同時','start'));
    timing.add(new Option('司会者の合図','manual'));
    timing.add(new Option('開始から指定秒後','delay'));
    timing.value = card.timing || 'start';
    timing.onchange = () => { card.timing = timing.value; list(); };
    const seconds = document.createElement('input');
    seconds.type = 'number';
    seconds.min = 1;
    seconds.max = 300;
    seconds.value = card.seconds || 5;
    seconds.setAttribute('aria-label','表示までの秒数');
    seconds.onchange = () => seconds.value = card.seconds = Math.min(300,Math.max(1,Math.round(+seconds.value)));
    const move = delta => {
      deck.splice(i, 1);
      deck.splice(i + delta, 0, card);
      list();
    };
    const up = button('↑', () => move(-1)), down = button('↓', () => move(1));
    up.disabled = !i;
    down.disabled = i === deck.length - 1;
    row.append(difficulty(i) + '匙', select, up, down);
    if (card.mode !== 'read') {
      row.append(img,file,timing);
      if (card.timing === 'delay') row.append(seconds,'秒後');
    }
    return row;
  }));
}

function fillGenre() {
  do { deck.push({mode:'read'}); } while (deck.length % 5);
}
$('add').onclick = () => {
  fillGenre();
  list();
  $('list').querySelector('.item:nth-last-child(5) .genre').select();
};
$('files').onchange = event => loadImages(event.target);

async function loadImages(input,card) {
  $('list').inert = $('add').disabled = true;
  loading = $('files').disabled = $('start').disabled = true;
  $('notice').textContent = '読み込み中…';
  let failed = 0;
  for (const file of input.files) {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.src = url;
    try {
      await img.decode();
      if (card) {
        if (card.url) URL.revokeObjectURL(card.url);
        card.url = url;
      } else deck.push({url, mode:'panel'});
    } catch {
      URL.revokeObjectURL(url);
      failed++;
    }
  }
  if (deck.length % 5) fillGenre();
  $('list').inert = $('add').disabled = false;
  $('files').value = '';
  loading = $('files').disabled = false;
  list();
  if (failed) $('notice').textContent += ' 読み込み失敗 ' + failed + '枚';
};

function stopDelay() {
  if (delayTimer != null) {
    clearTimeout(delayTimer);
    delayLeft = Math.max(0, delayLeft - (performance.now() - delayStart));
    delayTimer = null;
  }
}

function showImage() {
  if (phase !== 'open' || spoken()) return;
  visible = true;
  render();
}
$('show').onclick = showImage;

function canHint() {
  if (!visible) return false;
  const mode = deck[index].mode;
  return mode === 'panel' ? !!$('mask').querySelector('button:not([data-open])') : mode !== 'full' && step < 10;
}

function picture() {
  const mode = deck[index].mode;
  const amount = 1 - step / 10;
  $('photo').style.filter = mode === 'blur' ? 'blur(' + amount * $('stage').clientWidth / 20 + 'px)' : '';
  $('photo').style.transform = mode === 'zoom' ? 'scale(' + (1 + amount * 5) + ')' : '';
  $('photo').hidden = !visible;
}

new ResizeObserver(() => {
  if (['open','locked'].includes(phase)) picture();
}).observe($('stage'));

function hint(tile) {
  if (phase !== 'open' || !canHint()) return;
  if (deck[index].mode === 'panel') {
    const rest = $('mask').querySelectorAll('button:not([data-open])');
    const target = tile || rest[Math.floor(Math.random() * rest.length)];
    target.style.visibility = 'hidden';
    target.disabled = true;
    target.dataset.open = 'yes';
  } else step = Math.min(10,step+1);
  render();
}

function buzz(i, accepted = false) {
  if (!accepted && panelNet.connected()) return panelNet.buzz(i);
  if (phase !== 'open' || !teams[i] || teams[i].out) return;
  winner = i;
  phase = 'locked';
  render();
}

function animate() {
  const start = performance.now(), initial = step;
  let sent = start;
  function advance(now) {
    step = Math.min(10, initial + Math.max(0,now-start) / (100 * Number($('duration').value)));
    if (step >= 10) return render();
    picture();
    if (now - sent >= 180) {
      panelNet.sync();
      sent = now;
    }
    animation = requestAnimationFrame(advance);
  }
  animation = requestAnimationFrame(advance);
}

function render() {
  stopDelay();
  cancelAnimationFrame(animation);
  clearTimeout(timer);
  const open = phase === 'open', locked = phase === 'locked';
  const ready = phase === 'ready', result = phase === 'result', end = phase === 'end';
  const picking = phase === 'board';
  $('board').hidden = !picking;
  $('stage').hidden = picking;
  $('reselect').hidden = !ready;
  if (picking) drawBoard($('board'),boardData(),choose);
  if (result) {
    deck[index].used = true;
    visible = !spoken();
  }
  $('mask').hidden = !visible || end;
  $('cue').hidden = visible || end;
  $('cue').textContent = spoken() ? '読み上げ問題' : ready ? '画像問題' : '画像表示待ち';
  $('reveal').textContent = spoken() ? '解答終了' : '全体を公開';
  $('show').hidden = !open || visible || spoken();
  if (open && !visible && !spoken() && deck[index].timing === 'delay') {
    delayStart = performance.now();
    delayTimer = setTimeout(showImage,delayLeft);
  }
  $('round').textContent = end ? '最終結果' : picking ? '残り ' + deck.filter(c => !c.used).length + ' 問' :
    genre(index) + '　難易度 ' + difficulty(index) + ' ／ ' + difficulty(index) + '匙';
  $('status').textContent = picking ? teams[chooser].name + ' が選択' : ready ? '出題待ち' : open ? '早押し受付中' : locked ?
    teams[winner].name + ' が解答！' : end ? '大会終了' :
    winner === null ? '解答終了' : '正解！ ' + teams[winner].name + ' ＋' + difficulty(index) + '匙';
  teams.forEach((t,i) => {
    const b = $('teams').children[i];
    b.className = '';
    b.style.setProperty('--color', colors[i]);
    b.disabled = !open || t.out;
    if (i === winner && !end) b.className = 'chosen';
    const score = b.lastElementChild;
    score.textContent = t.points + '匙' + (t.out && !end ? ' ×' : '');
  });
  $('go').hidden = !ready;
  $('hint').hidden = !open || !canHint();
  $('auto').hidden = $('hint').hidden;
  $('auto').textContent = paused ? '自動再生' : '自動停止';
  $('yes').hidden = $('no').hidden = $('cancel').hidden = !locked;
  $('reveal').hidden = !open;
  $('next').hidden = !result && !end;
  $('next').textContent = end ? '再戦する' : deck.every(c => c.used) ? '結果を見る' : 'パネルに戻る';
  $('champion').hidden = !end;
  if (end) $('photo').hidden = true;
  if (picking) {
    $('photo').hidden = true;
    return panelNet.sync();
  }
  if (end) {
    const top = Math.max(...teams.map(t => t.points));
    $('champion').textContent = top ? '優勝　' + teams.filter(t => t.points === top).map(t => t.name).join('・') : '全組 0匙';
    panelNet.sync();
    return;
  }
  if (result) {
    step = 10;
    $('mask').replaceChildren();
  }
  for (const b of $('mask').children) b.disabled = !open || !!b.dataset.open;
  picture();
  panelNet.sync();
  if (open && !paused && canHint() && continuous()) animate();
  else if (open && !paused && canHint()) timer = setTimeout(() => hint(), (Number($('speed').value) || 2) * 1000);
}

function prepare() {
  phase = 'ready';
  visible = false;
  delayLeft = (deck[index].seconds || 5) * 1000;
  winner = null;
  step = 0;
  paused = !continuous() && !$('speed').selectedIndex;
  teams.forEach(t => t.out = false);
  $('photo').hidden = true;
  if (spoken()) $('photo').removeAttribute('src');
  else $('photo').src = deck[index].url;
  const size = Number($('size').value);
  $('mask').style.gridTemplateColumns = 'repeat(' + size + ',1fr)';
  $('mask').replaceChildren();
  if (deck[index].mode === 'panel') {
    for (let i = 1; i <= size * size; i++) {
      const tile = button(i, () => hint(tile));
      $('mask').append(tile);
    }
  }
  render();
}

$('start').onclick = () => {
  teams = [...document.querySelectorAll('#names input')].slice(0, Number($('count').value))
    .map((input, i) => ({name:input.value.trim() || 'チーム' + (i + 1), points:0}));
  $('teams').replaceChildren(...teams.map((t,i) => {
    const b = button((i + 1) + '　' + t.name, () => buzz(i));
    b.append(document.createElement('span'));
    return b;
  }));
  chooser = index = 0;
  deck.forEach(c => c.used = false);
  $('setup').hidden = true;
  $('game').hidden = false;
  selection();
};
$('reselect').onclick = selection;
$('go').onclick = () => {
  visible = !spoken() && (!deck[index].timing || deck[index].timing === 'start');
  phase = 'open';
  render();
};
$('auto').onclick = () => { paused = !paused; render(); };
$('hint').onclick = () => hint();
$('yes').onclick = () => {
  teams[winner].points += difficulty(index);
  chooser = winner;
  phase = 'result';
  render();
};
function resume(miss) {
  if (miss) teams[winner].out = true;
  winner = null;
  phase = teams.every(t => t.out) ? 'result' : 'open';
  render();
}
$('no').onclick = () => resume(true);
$('cancel').onclick = () => resume(false);
$('reveal').onclick = () => { phase = 'result'; render(); };
$('next').onclick = () => {
  if (phase === 'end') return $('start').click();
  if (deck.some(c => !c.used)) {
    selection();
  } else {
    phase = 'end';
    render();
  }
};
$('back').onclick = () => {
  if (phase !== 'end' && !confirm('獲得した匙をリセットして設定に戻りますか？')) return;
  clearTimeout(timer);
  cancelAnimationFrame(animation);
  stopDelay();
  phase = 'setup';
  panelNet.close();
  $('game').hidden = true;
  $('setup').hidden = false;
};
document.addEventListener('keydown', e => {
  if (!e.repeat && !e.isComposing && !e.metaKey && !e.ctrlKey && !e.altKey && /^[1-6]$/.test(e.key)) buzz(Number(e.key)-1);
});
$('full').hidden = !document.fullscreenEnabled;
$('full').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();

panelNet.init();
