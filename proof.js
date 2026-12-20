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
  let round, results, selected;

  function start() {
    round = makeRound();
    results = [];
    $('#summary').hidden = true;
    $('#quiz').hidden = false;
    question();
  }

  function progress() {
    $('#score').textContent = '正解 ' + results.filter(r => r.ok).length + ' / ' + round.length;
    $('#progress').replaceChildren(...round.map((_, i) => {
      const mark = document.createElement('span');
      mark.textContent = results[i] ? (results[i].ok ? '○' : '×') : i + 1;
      if (i === results.length) mark.className = 'current';
      return mark;
    }));
  }

  function question() {
    progress();
    const {shown, reading} = round[results.length];
    $('#number').textContent = '第 ' + (results.length + 1) + ' 問';
    $('#reading').textContent = reading;
    $('#feedback').textContent = '';
    next.hidden = true;
    keep.hidden = $('#hint').hidden = false;
    $('#word').replaceChildren(...Array.from(shown, (char, i) => {
      const tile = document.createElement('button');
      tile.textContent = char;
      tile.setAttribute('aria-pressed', 'false');
      tile.onclick = () => {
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
    results.push({ok, entry});
    progress();
    form.hidden = keep.hidden = $('#hint').hidden = true;
    Array.from($('#word').children).forEach((tile, i) => {
      tile.disabled = true;
      tile.setAttribute('aria-pressed', 'false');
      if (answer[i] !== shown[i]) tile.className = 'wrong';
    });
    $('#feedback').textContent = (ok ? '○ 正解！' : '× 残念！') +
      (answer === shown ? 'そのままで正解です。' : '正しい表記は「' + answer + '」です。');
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
    if (!$('#summary').hidden) return start();
    if (results.length < round.length) return question();
    $('#quiz').hidden = true;
    $('#feedback').textContent = '';
    $('#summary').hidden = false;
    $('#total').textContent = results.filter(r => r.ok).length + ' / ' + round.length;
    $('#review').replaceChildren(...results.map(({ok, entry}, i) => {
      const line = document.createElement('p');
      line.textContent = ok ? '○　' + entry : '×　' + entry + ' → ' + round[i].answer;
      return line;
    }));
    next.textContent = 'もう一度遊ぶ';
  };
  start();
}
