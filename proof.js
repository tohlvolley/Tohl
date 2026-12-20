'use strict';
// 正しい表記、読み、誤字を一つ含む表記
const bank = [
  ['一石二鳥','いっせきにちょう','一石二島'],
  ['一生懸命','いっしょうけんめい','一生県命'],
  ['試行錯誤','しこうさくご','思行錯誤'],
  ['異口同音','いくどうおん','意口同音'],
  ['以心伝心','いしんでんしん','以心電心'],
  ['危機一髪','ききいっぱつ','危機一発'],
  ['起死回生','きしかいせい','起死改生'],
  ['大器晩成','たいきばんせい','大器晩制'],
  ['絶体絶命','ぜったいぜつめい','絶対絶命'],
  ['四面楚歌','しめんそか','四面祖歌'],
  ['温故知新','おんこちしん','温古知新'],
  ['弱肉強食','じゃくにくきょうしょく','弱肉強色'],
  ['無我夢中','むがむちゅう','無我霧中'],
  ['臨機応変','りんきおうへん','臨機応返'],
  ['前代未聞','ぜんだいみもん','前代末聞'],
  ['単刀直入','たんとうちょくにゅう','短刀直入'],
  ['優柔不断','ゆうじゅうふだん','優重不断'],
  ['半信半疑','はんしんはんぎ','半信半議'],
  ['単純明快','たんじゅんめいかい','単純名快'],
  ['油断大敵','ゆだんたいてき','油断大適'],
  ['図書館','としょかん','図書官'],
  ['博物館','はくぶつかん','博物官'],
  ['冷蔵庫','れいぞうこ','冷造庫'],
  ['自転車','じてんしゃ','自伝車'],
  ['新幹線','しんかんせん','新管線'],
  ['水族館','すいぞくかん','水属館'],
  ['運動会','うんどうかい','運働会'],
  ['美容院','びよういん','美用院'],
  ['消火器','しょうかき','消花器'],
  ['映画館','えいがかん','映面館'],
  ['美術館','びじゅつかん','美述館'],
  ['卒業式','そつぎょうしき','卒業試'],
  ['洗濯機','せんたくき','洗択機'],
  ['好奇心','こうきしん','好寄心'],
  ['地平線','ちへいせん','地平泉'],
  ['望遠鏡','ぼうえんきょう','望遠境'],
  ['駐車場','ちゅうしゃじょう','注車場'],
  ['貯金箱','ちょきんばこ','貯銀箱'],
  ['郵便局','ゆうびんきょく','郵便曲'],
  ['飛行機','ひこうき','飛幸機'],
  ['五里霧中', 'ごりむちゅう', '五里夢中'],
  ['一心同体', 'いっしんどうたい', '一身同体'],
  ['一網打尽', 'いちもうだじん', '一網打陣'],
  ['一喜一憂', 'いっきいちゆう', '一喜一優'],
  ['一進一退', 'いっしんいったい', '一進一体'],
  ['一朝一夕', 'いっちょういっせき', '一兆一夕'],
  ['一触即発', 'いっしょくそくはつ', '一触速発'],
  ['一念発起', 'いちねんほっき', '一年発起'],
  ['一刀両断', 'いっとうりょうだん', '一刀両段'],
  ['千載一遇', 'せんざいいちぐう', '千才一遇'],
  ['意味深長', 'いみしんちょう', '意味深調'],
  ['意気投合', 'いきとうごう', '意気統合'],
  ['意気消沈', 'いきしょうちん', '意気小沈'],
  ['取捨選択', 'しゅしゃせんたく', '取捨選濯'],
  ['因果応報', 'いんがおうほう', '因果応法'],
  ['栄枯盛衰', 'えいこせいすい', '栄古盛衰'],
  ['快刀乱麻', 'かいとうらんま', '解刀乱麻'],
  ['完全無欠', 'かんぜんむけつ', '完全無決'],
  ['勧善懲悪', 'かんぜんちょうあく', '勧善懲握'],
  ['喜怒哀楽', 'きどあいらく', '喜怒愛楽'],
  ['奇想天外', 'きそうてんがい', '奇想転外'],
  ['疑心暗鬼', 'ぎしんあんき', '疑心暗記'],
  ['空前絶後', 'くうぜんぜつご', '空前絶語'],
  ['公明正大', 'こうめいせいだい', '公明盛大'],
  ['荒唐無稽', 'こうとうむけい', '荒唐無形'],
  ['自画自賛', 'じがじさん', '自我自賛'],
  ['自業自得', 'じごうじとく', '自業自徳'],
  ['自暴自棄', 'じぼうじき', '自暴自気'],
  ['心機一転', 'しんきいってん', '新機一転'],
  ['真剣勝負', 'しんけんしょうぶ', '真険勝負'],
  ['異体同心', 'いたいどうしん', '異体同身'],
  ['大義名分', 'たいぎめいぶん', '大義名文'],
  ['適材適所', 'てきざいてきしょ', '適財適所'],
  ['天真爛漫', 'てんしんらんまん', '天真爛満'],
  ['東奔西走', 'とうほんせいそう', '東奔西奏'],
  ['支離滅裂', 'しりめつれつ', '支離滅列'],
  ['不言実行', 'ふげんじっこう', '不言実効'],
  ['粉骨砕身', 'ふんこつさいしん', '粉骨砕心'],
  ['傍若無人', 'ぼうじゃくぶじん', '傍若無仁'],
  ['有言実行', 'ゆうげんじっこう', '有言実効']
];

function shuffle(items) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

function makeRound() {
  return shuffle(shuffle([...bank]).slice(0, 10).map(([answer, reading, typo], i) =>
    ({answer, reading, shown: i < 3 ? answer : typo})));
}

if (typeof module !== 'undefined') module.exports = {bank, makeRound};
else play();

function play() {
  const $ = selector => document.querySelector(selector);
  const form = $('form'), edit = $('#edit'), next = $('#next'), keep = $('#keep');
  let round, results, selected, streak, audio;
  const sound = $('#sound');
  sound.onclick = () => {
    const on = sound.getAttribute('aria-pressed') !== 'true';
    sound.setAttribute('aria-pressed', String(on));
    sound.textContent = on ? '♪ 音 ON' : '♪ 音 OFF';
    if (!on) { audio?.close(); audio = undefined; }
    else chime([523, 784]);
  };

  // Short synthesized cues, scheduled on the audio clock after a user gesture.
  function chime(notes, spacing = 0.09, delay = 0) {
    if (!window.AudioContext || sound.getAttribute('aria-pressed') !== 'true') return;
    audio ??= new AudioContext();
    if (audio.state === 'suspended') audio.resume();
    notes.forEach((hz, i) => {
      const tone = audio.createOscillator(), gain = audio.createGain();
      const t = audio.currentTime + i * spacing + delay;
      tone.type = 'triangle';
      tone.frequency.value = hz;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.13, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      tone.connect(gain).connect(audio.destination);
      tone.start(t);
      tone.stop(t + 0.33);
    });
  }

  function confetti() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    $('#burst').replaceChildren(...Array.from({length: 36}, (_, i) => {
      const piece = document.createElement('i');
      piece.style.setProperty('--x', (Math.random() - 0.5) * 95 + 'cqw');
      piece.style.setProperty('--y', -60 - Math.random() * 160 + 'px');
      piece.style.animationDelay = i * 4 + 'ms';
      return piece;
    }));
  }

  function start() {
    round = makeRound();
    results = [];
    streak = 0;
    $('#summary').hidden = true;
    $('#quiz').hidden = false;
    question();
  }

  function progress() {
    $('#score').textContent = '正解 ' + results.filter(r => r.ok).length + ' / ' + round.length;
    $('#combo').textContent = streak ? streak + ' 連続正解！' : '連続正解 0';
    $('#progress').replaceChildren(...round.map((_, i) => {
      const mark = document.createElement('span');
      mark.textContent = results[i] ? (results[i].ok ? '○' : '×') : i + 1;
      if (i === results.length) mark.className = 'current';
      return mark;
    }));
  }

  function question() {
    $('#quiz').className = results.length === round.length - 1 ? 'final' : '';
    $('#burst').replaceChildren();
    progress();
    const {shown, reading} = round[results.length];
    $('#number').textContent = '第 ' + (results.length + 1) + ' 問';
    if ($('#quiz').classList.contains('final')) $('#number').textContent = '最終問題';
    $('#reading').textContent = reading;
    $('#feedback').textContent = '';
    next.hidden = true;
    keep.hidden = $('#hint').hidden = false;
    $('#word').replaceChildren(...Array.from(shown, (char, i) => {
      const tile = document.createElement('button');
      tile.textContent = char;
      tile.style.animationDelay = i * 70 + 'ms';
      tile.setAttribute('aria-pressed', 'false');
      tile.onclick = () => {
        chime([440 + i * 90]);
        selected = i;
        for (const b of $('#word').children) b.setAttribute('aria-pressed', b === tile);
        $('#hint').hidden = true;
        form.hidden = false;
        edit.value = $('small').textContent = '';
        edit.focus();
      };
      return tile;
    }));
  }

  function grade(entry) {
    const {answer, shown} = round[results.length];
    const ok = entry === answer;
    streak = ok ? streak + 1 : 0;
    $('#quiz').classList.add(ok ? 'win' : 'miss');
    chime([220, 220, 294], 0.08);
    chime(ok ? (streak >= 3 ? [523,659,784,1047,1319] : [523,784,1047]) : [196,147,98], 0.09, 0.32);
    if (ok) confetti();
    results.push({ok, entry});
    progress();
    form.hidden = keep.hidden = $('#hint').hidden = true;
    Array.from($('#word').children).forEach((tile, i) => {
      tile.disabled = true;
      tile.setAttribute('aria-pressed', 'false');
      if (answer[i] !== shown[i]) {
        tile.className = 'corrected';
        tile.style.animationDelay = '';
        tile.textContent = answer[i];
      }
    });
    const change = Array.from(shown).findIndex((c, i) => c !== answer[i]);
    const verdict = document.createElement('b');
    verdict.textContent = ok ? '○ 正解！' : '× 残念！';
    $('#feedback').replaceChildren(verdict, change < 0 ? '「そのまま」が正解' :
      shown[change] + ' → ' + answer[change] + '　正解は「' + answer + '」');
    next.textContent = results.length === round.length ? '結果を見る' : '次の問題へ →';
    next.hidden = false;
    next.focus();
  }

  keep.onclick = () => grade(round[results.length].shown);
  form.onsubmit = event => {
    event.preventDefault();
    const chars = Array.from(round[results.length].shown);
    const value = edit.value.trim().normalize();
    if (Array.from(value).length !== 1 || value === chars[selected]) {
      $('small').textContent = '選んだ字とは違う一文字を入力してください。';
      edit.select();
      return;
    }
    chars[selected] = value;
    grade(chars.join(''));
  };
  next.onclick = () => {
    chime(results.length === round.length && $('#summary').hidden ?
      [392,523,659,784,659,784,1047] : results.length === round.length - 1 ?
      [262,330,392,523,659] : [392,523]);
    if (!$('#summary').hidden) return start();
    if (results.length < round.length) return question();
    $('#quiz').hidden = true;
    $('#feedback').textContent = '';
    $('#summary').hidden = false;
    const score = results.filter(r => r.ok).length;
    $('#rank').textContent = score === round.length ? '全問正解！ 校正の達人' :
      score >= 8 ? 'お見事！ 校正名人' : '校正完了';
    $('#total').textContent = score + ' / ' + round.length;
    $('#review').replaceChildren(...results.map(({ok, entry}, i) => {
      const line = document.createElement('p');
      line.textContent = ok ? '○　' + entry : '×　' + entry + ' → ' + round[i].answer;
      return line;
    }));
    next.textContent = 'もう一度遊ぶ';
  };
  start();
}
