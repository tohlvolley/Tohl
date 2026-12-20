const test = require('node:test');
const assert = require('node:assert/strict');
const {bank, makeRound} = require('../proof.js');

test('each typo changes exactly one character', () => {
  for (const [answer, reading, typo] of bank) {
    assert.ok(reading);
    assert.equal(answer.length, typo.length);
    assert.equal([...answer].filter((c, i) => c !== typo[i]).length, 1, answer);
  }
});

test('ten distinct questions include three unchanged words', () => {
  const round = makeRound();
  assert.equal(round.length, 10);
  assert.equal(new Set(round.map(q => q.answer)).size, 10);
  assert.equal(round.filter(q => q.answer === q.shown).length, 3);
});

test('distinct prompts include the homophone trap 五里夢中', () => {
  assert.ok(bank.length >= 80);
  assert.equal(new Set(bank.flatMap(([word, , typo]) => [word, typo])).size, bank.length * 2);
  assert.deepEqual(bank.find(([word]) => word === '五里霧中'), ['五里霧中', 'ごりむちゅう', '五里夢中']);
});
