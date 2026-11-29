# 和銅開珎バトラー：友達とのオンライン対戦

GitHub Pagesはゲーム画面を配信し、Cloudflare Workers + Durable Objectsが部屋・手番・解答・制限時間を管理します。遊ぶ友達はCloudflareやGitHubのアカウント不要です。

## 最初の1回だけ：対戦サーバーを公開する

CloudflareとGitHubを連携しただけではサーバーは公開されません。次の設定で、このリポジトリのサーバーを公開します。

1. Cloudflareのダッシュボードで **Workers & Pages** を開きます。
2. **Create application（アプリケーションを作成）** から、GitHubのリポジトリを読み込んで **Worker** を作成します。PagesではなくWorkerを選んでください。
3. リポジトリは **tohlvolley/Tohl**、ブランチは **main** を選びます。
4. ビルド設定を次のように指定します。詳細設定にルートディレクトリの項目があります。

   | 項目 | 値 |
   | --- | --- |
   | Worker名 | `wado-friends` |
   | Root directory / ルートディレクトリ | `online` |
   | Build command / ビルドコマンド | 空欄 |
   | Deploy command / デプロイコマンド | `npm run deploy` |

   npmの依存関係は `online/package-lock.json` からインストールされます。依存関係を自動インストールしない設定にしている場合は、ビルドコマンドに `npm ci` を指定します。
5. **Deploy（デプロイ）** を押します。Durable Objectsの作成・接続も `wrangler.jsonc` の設定から行われます。SQLite形式のDurable Objectsを使用します。
6. 完了した画面にある **`https://wado-friends.あなたのサブドメイン.workers.dev`** をコピーします。このURLはサーバー用で、開いてゲーム画面が出なくても正常です。末尾に `/health` を付けて開くと `"ok":true` と表示されます。
7. [オンライン対戦画面](https://tohlvolley.github.io/Tohl/wado-online.html) の「対戦サーバーURL」へ、そのURLを貼り付けます。名前を入れて「部屋を作る」を押します。

Cloudflare側の画面構成や表記は変わることがあります。設定画面が見つからない場合は、今表示されている画面を共有してください。パスワード・APIトークンを送る必要はありません。

Workers Buildsを設定すると、以後 `main` のサーバーコード更新も自動公開されます。GitHub PagesとWorkerは別々の公開先です。Cloudflareの無料枠・利用上限などは、ご自身のアカウントの現在の表示を確認してください。

### PCのコマンドから公開する方法（上の画面操作の代わり）

Node.js 22以上とGitがあるPCでは、次の方法でも同じサーバーを公開できます。

```sh
git clone https://github.com/tohlvolley/Tohl.git
cd Tohl/online
npm ci
npx wrangler login
npm run deploy
```

`wrangler login` で開くブラウザで、ご自身がCloudflareへのログインを許可します。公開完了時に表示される `workers.dev` のURLをゲームに貼り付けます。すでにリポジトリを取得済みなら、その `online` フォルダから実行してください。

## 友達と遊ぶ

1. 部屋を作った人が「招待URLをコピー」を押し、友達1人に送ります。
2. 友達はそのURLを開き、名前を入れて「この部屋に参加」を押します。招待URLにはサーバーの接続先も入るので、友達の設定は不要です。
3. 部屋を作った人が制限時間・問題数・準備時間を設定して「設定を反映」を押します。
4. 2人とも「準備完了」を押すと開始します。部屋を作った人が先攻です。
5. 準備中は全問題を見て考えられます。手番になったら共通欄に漢字1文字を入力します。正解したら交代、不正解では時間が戻りません。
6. 終了後は解答を確認でき、両者が同意すると再戦します。

同じブラウザで再読み込みすると同じ席に戻れます。切断中も時間は進み、サーバーが時間切れを判定します。別端末や別ブラウザには席を引き継げません。招待URLを知っている人が先着で入室でき、観戦・公開マッチングはありません。部屋は2人まで、作成から24時間有効です。

## 開発・検証

```sh
cd online
npm ci
npm test
npm run check
npm run dev
```

別ターミナルでリポジトリ直下から `python3 -m http.server 8018` を起動し、`http://127.0.0.1:8018/wado-online.html` を開きます。接続先は `http://127.0.0.1:8787`。2つの別ブラウザ／別ブラウザコンテキストで検証できます。

ブラウザ統合テストはリポジトリ直下から `node tests/wado-online.browser.cjs`（PlaywrightとChromium、上記2サーバーが必要）。

## 設定・実装

- `wrangler.jsonc`：公開設定。別サイトから使う場合は `ALLOWED_ORIGINS` にそのサイトのオリジンを追加します。通常の公開サイトは `https://tohlvolley.github.io`。開発用に localhost の8018番も許可しています。
- `src/worker.mjs`：HTTP入室、WebSocket、席の認証、永続化、アラーム、部屋の期限、部屋作成の回数制限（同一IPから10分で10回）。
- `src/room-core.mjs`：出題・手番・採点・制限時間・再戦。クライアントの残り時間や勝敗申告は信用せずサーバーが決定します。
- 席の秘密情報はブラウザ内に保存し、招待URLには含めません。サーバーにはハッシュを保存します。同じ席で複数タブを開いた場合は新しい接続を優先します。
- 対戦終了までは未回答の正解と熟語一覧を配信しません。ただし問題集自体は既存の公開リポジトリに収録済みのため、辞書やソースの参照まで防ぐ仕組みではありません。身内での対戦を想定しています。

既存の同じ端末で遊ぶ対戦は、サーバーを公開しなくても引き続き利用できます。
