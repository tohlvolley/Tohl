# 和銅開珎バトラーの問題データ

`questions.json` は、JMdict の二字語を組み合わせた1,000問の派生データです。

- 原データの権利者：Electronic Dictionary Research and Development Group (EDRDG)
- 原辞書：https://www.edrdg.org/jmdict/j_jmdict.html
- 利用条件：https://www.edrdg.org/edrdg/licence.html （辞書の派生データとして同じライセンス条件で配布）
- JSON変換：scriptin/jmdict-simplified
- リリース：https://github.com/scriptin/jmdict-simplified/releases/tag/3.6.2%2B20261102210542
- 辞書日付：2026-11-02。元JSONのSHA-256は問題JSONに収録。
- 常用漢字の字種：2010年の2,136字。`assets/kanji/joyo-2010.tsv` を使用。

## 検証方法

上・左は中央の字の前、右・下は後につけます。上下左右と答えの計5字はすべて常用漢字です。手掛かりの四語は古語・廃語・珍語専用、固有名詞専用、略語専用の項目を除いた現代語を使い、最低二語はJMdictのcommon指定を持ちます。初級は四語common、中級は三語、上級は二語を基準にしています。これは一般性の目安で、個人の知識によって体感難易度は変わります。

一意性の照合は手掛かり候補より広い範囲で行います。JMdictの常用漢字のみの全二字語を `two-kanji-words.json` に収録し、全常用漢字を中央の候補として四語すべてが収録される字を列挙、一字だけの問題を採用します。上・左／右・下を入れ替えただけの重複も除きます。これは採用辞書の収録範囲内での一意性です。日本語全体の未収録語・固有名詞までを保証するものではありません。

1対局の問題数は1〜36問で、三段階の難易度からほぼ均等に、答えの字が重複しないよう抽選します。標準の25問では初級9、中級8、上級8問です。問題・回答・四熟語・難易度はJSONで確認できます。二字語の索引は検証用で、対局画面では読み込みません。

## 再生成

元リリースのJSONを展開し、リポジトリ直下から実行します。

```
python tools/build-wado.py /path/to/jmdict-eng-3.6.2.json
node tests/wado.test.cjs
```

生成スクリプトの固定シードにより同じ辞書から再生成できます。ゲームでの対局問題の抽選は毎回ランダムです。
