'use strict';
const $ = id => document.getElementById(id);
const modes = {panel:'番号パネル', blur:'ぼかし', zoom:'ズームアウト', full:'全体表示'};
const colors = ['#ff8996','#70cbff','#ffdb67','#79e4bb','#caa9ff','#ffa677'];
const deck = [];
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
  $('start').disabled = loading || !deck.length;
  $('list').replaceChildren(...deck.map((card, i) => {
    const row = document.createElement('div');
    row.className = 'item';
    const img = new Image();
    img.src = card.url;
    img.alt = '第' + (i + 1) + '問';
    const select = document.createElement('select');
    select.setAttribute('aria-label', img.alt + 'の形式');
    for (const [key, title] of Object.entries(modes)) select.add(new Option(title, key));
    select.value = card.mode;
    select.onchange = () => card.mode = select.value;
    const move = delta => {
      deck.splice(i, 1);
      deck.splice(i + delta, 0, card);
      list();
    };
    const up = button('↑', () => move(-1)), down = button('↓', () => move(1));
    up.disabled = !i;
    down.disabled = i === deck.length - 1;
    row.append(String(i + 1), img, select, up, down, button('削除', () => {
      URL.revokeObjectURL(card.url);
      deck.splice(i, 1);
      list();
    }));
    return row;
  }));
}

$('files').onchange = async event => {
  loading = $('files').disabled = $('start').disabled = true;
  $('notice').textContent = '読み込み中…';
  let failed = 0;
  for (const file of event.target.files) {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.src = url;
    try {
      await img.decode();
      deck.push({url, mode:'panel'});
    } catch {
      URL.revokeObjectURL(url);
      failed++;
    }
  }
  $('files').value = '';
  loading = $('files').disabled = false;
  $('notice').textContent = failed ? failed + ' 枚を読み込めませんでした。' : '画像ごとに形式と順番を選べます。';
  list();
};

function canHint() {
  const mode = deck[index].mode;
  return mode === 'panel' ? !!$('mask').querySelector('button:not([data-open])') : mode !== 'full' && step < 10;
}

function picture() {
  const mode = deck[index].mode;
  const amount = 1 - step / 10;
  $('photo').style.filter = mode === 'blur' ? 'blur(' + amount * $('stage').clientWidth / 20 + 'px)' : '';
  $('photo').style.transform = mode === 'zoom' ? 'scale(' + (1 + amount * 5) + ')' : '';
  $('photo').hidden = phase === 'ready';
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
  } else step++;
  render();
}

function buzz(i, accepted = false) {
  if (!accepted && panelNet.connected()) return panelNet.buzz(i);
  if (phase !== 'open' || !teams[i] || teams[i].out) return;
  winner = i;
  phase = 'locked';
  render();
}

function render() {
  clearTimeout(timer);
  const open = phase === 'open', locked = phase === 'locked';
  const ready = phase === 'ready', result = phase === 'result', end = phase === 'end';
  $('round').textContent = end ? '最終結果' : '第 ' + (index + 1) + ' / ' + deck.length + ' 問';
  $('status').textContent = ready ? '出題待ち' : open ? '早押し受付中' : locked ?
    teams[winner].name + ' が解答！' : end ? '大会終了' :
    winner === null ? '全体公開' : '正解！ ' + teams[winner].name;
  teams.forEach((t,i) => {
    const b = $('teams').children[i];
    b.className = '';
    b.style.setProperty('--color', colors[i]);
    b.disabled = !open || t.out;
    if (i === winner && !end) b.className = 'chosen';
    const score = b.lastElementChild;
    score.textContent = t.points + ' 点' + (t.out && !end ? ' ×' : '');
  });
  $('go').hidden = !ready;
  $('hint').hidden = !open || !canHint();
  $('auto').hidden = $('hint').hidden;
  $('auto').textContent = paused ? '自動再生' : '自動停止';
  $('yes').hidden = $('no').hidden = $('cancel').hidden = !locked;
  $('reveal').hidden = !open;
  $('next').hidden = !result && !end;
  $('next').textContent = end ? '再戦する' : index + 1 === deck.length ? '結果を見る' : '次の問題';
  $('champion').hidden = !end;
  $('photo').hidden = end;
  if (end) {
    const top = Math.max(...teams.map(t => t.points));
    $('champion').textContent = top ? '優勝　' + teams.filter(t => t.points === top).map(t => t.name).join('・') : '全組 0 点';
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
  if (open && !paused && canHint()) timer = setTimeout(() => hint(), (Number($('speed').value) || 2) * 1000);
}

function prepare() {
  phase = 'ready';
  winner = null;
  step = 0;
  paused = !$('speed').selectedIndex;
  teams.forEach(t => t.out = false);
  $('photo').hidden = true;
  $('photo').src = deck[index].url;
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
  index = 0;
  $('setup').hidden = true;
  $('game').hidden = false;
  prepare();
};
$('go').onclick = () => { phase = 'open'; render(); };
$('auto').onclick = () => { paused = !paused; render(); };
$('hint').onclick = () => hint();
$('yes').onclick = () => {
  teams[winner].points += Number($('points').value);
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
  if (index + 1 < deck.length) {
    index++;
    prepare();
  } else {
    phase = 'end';
    render();
  }
};
$('back').onclick = () => {
  if (phase !== 'end' && !confirm('得点をリセットして設定に戻りますか？')) return;
  clearTimeout(timer);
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
