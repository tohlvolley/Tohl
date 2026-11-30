# 和銅開珎バトラーの待機曲

`wado-lobby-reset.mp3` はこのゲーム用に新しく作ったオリジナル曲です。
以前の待機曲のメロディ・コード進行・リズムパターンを使用せず、約61秒・32小節の一曲として構成しています。

- 126 BPM、Eメジャーを軸にした8小節の進行
- イントロ → 主題 → 別フレーズ → 主題の展開
- エレクトリックピアノ、FMリード、ベース、コードのアクセント、ドラム
- すべてプログラムで合成した楽器・打楽器。既存曲や外部の録音・サンプルは使用していません。
- ステレオのディレイと残響を含め、32小節でループします。

生成用の譜面と音色の定義は `tools/build-wado-lobby-music.py` に含まれます。

```sh
python -m pip install numpy scipy
python tools/build-wado-lobby-music.py
```

MP3への変換にはffmpegが必要です。ゲーム実行時にはインストール不要です。


## ゲーム内のBGM音量

待機・対戦・終了後の3曲を実際のWeb Audio音源から書き出し、FFmpegのEBU R128測定で **-26 LUFS** に揃えています。補正値は `puzzle-audio.js` の `MUSIC_LEVELS`、測定結果は `loudness-calibration.json` に記録しています。補正後のトゥルーピークは各曲とも -9 dBTP未満です。

効果音で音楽を一時停止・減衰させず、固定ゲインによる補正のみを使用します。曲を変更した場合は再測定してください。音源ファイル単体の音量ではなく、ゲーム内で出力される音量を揃えています。

再測定（リポジトリ直下を8018番で配信し、Playwright・Chromium・FFmpegを使用）:

```sh
node tools/measure-wado-music.cjs
# 補正前の音源を測る場合:
node tools/measure-wado-music.cjs --raw
```
