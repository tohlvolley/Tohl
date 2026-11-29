# 和銅開珎バトラーの問題データ

`questions.json` は、JMdict の二字語を組み合わせた3,000問の派生データです。

- 原データの権利者：Electronic Dictionary Research and Development Group (EDRDG)
- 原辞書：https://www.edrdg.org/jmdict/j_jmdict.html
- 利用条件：https://www.edrdg.org/edrdg/licence.html （辞書の派生データとして同じライセンス条件で配布）
- JSON変換：scriptin/jmdict-simplified
- リリース：https://github.com/scriptin/jmdict-simplified/releases/tag/3.6.2%2B20261102210542
- 辞書日付：2026-11-02。元JSONのSHA-256は問題JSONに収録。
- 常用漢字の字種：2010年の2,136字。`assets/kanji/joyo-2010.tsv` を使用。

## 検証方法

上・左は中央の字の前、右・下は後につけます。上下左右と答えの計5字はすべて常用漢字です。手掛かりの四語はすべてJMdictのcommon指定がある現代の一般語に限定し、古語・廃語・珍語・略語・固有名詞・専門分野のみの語義は候補から除いています。さらにwordfreq 3.1.1の日本語large語彙表で、四語それぞれのZipf使用頻度が3.5以上の語だけを使用します。生成時は各中央字について合計頻度が高い組み合わせを優先します。使用頻度は平易さの目安で、すべて小学校で学ぶ語という保証ではありません。

難易度は四語の最低頻度で分けます。初級は4.15以上、中級は3.8以上、上級も3.5以上とし、各1,000問。`wordFrequencies` に四語のZipf値を保存しています。

一意性の照合は手掛かり候補より広い範囲で行います。JMdictの常用漢字のみの全二字語を `two-kanji-words.json` に収録し、全常用漢字を中央の候補として四語すべてが収録される字を列挙、一字だけの問題を採用します。上・左／右・下を入れ替えただけの重複も除きます。これは採用辞書の収録範囲内での一意性です。日本語全体の未収録語・固有名詞までを保証するものではありません。

1対局の問題数は1〜36問で、三段階の難易度からほぼ均等に、答えの字が重複しないよう抽選します。標準の25問では初級9、中級8、上級8問です。問題・回答・四熟語・難易度はJSONで確認できます。二字語の索引は検証用で、対局画面では読み込みません。

## 再生成

元リリースのJSONを展開し、リポジトリ直下から実行します。

```
python -m pip install wordfreq==3.1.1
python tools/build-wado.py /path/to/jmdict-eng-3.6.2.json
node tests/wado.test.cjs
```

生成スクリプトの固定シードにより同じ辞書から再生成できます。ゲームでの対局問題の抽選は毎回ランダムです。


## 語の使用頻度の出典

- wordfreq 3.1.1、日本語large語彙表：Robyn Speer / [rspeer/wordfreq](https://github.com/rspeer/wordfreq)
- データは [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)、ライブラリのコードはApache-2.0。ゲームにはライブラリ本体を含めず、頻度値を付けた派生問題データを配布しています。
- 引用：Robyn Speer (2022), rspeer/wordfreq v3.0, [Zenodo](https://doi.org/10.5281/zenodo.7199437)。使用版は3.1.1です。
- 原データに含まれる各コーパスと著者の表示は [wordfreq-NOTICE.md](wordfreq-NOTICE.md) を参照してください。頻度情報を含む派生データも同じCC BY-SA条件で提供します。

オフライン・オンラインとも同じ3,000問を使用します。オンラインの問題集を更新するにはWorkerの最新コミットをデプロイしてください。
