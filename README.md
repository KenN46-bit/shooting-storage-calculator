# 写真・動画 撮影容量シミュレーター

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE) [![Demo](https://img.shields.io/badge/demo-pages.dev-orange.svg)](https://shooting-storage-calculator.pages.dev/)

写真の枚数・平均ファイルサイズ、動画のビットレート・撮影時間から、必要なメモリーカード容量を算出する依存関係なしの静的サイトです。

## 公開URL

- サイト: https://shooting-storage-calculator.pages.dev/
- GitHub: https://github.com/KenN46-bit/shooting-storage-calculator

## 使い方

`index.html` をブラウザで開くだけで動作します。すべての計算はブラウザ内で行われ、入力内容は必要に応じてその端末の localStorage にのみ保存されます。

## テスト

Node.js 18 以降で以下を実行できます。

```sh
npm test
```

## 公開

ビルド不要です。Cloudflare Pagesでは、プロジェクトのルートをDirect Uploadとしてデプロイします。

```sh
npx wrangler pages deploy . --project-name=shooting-storage-calculator --branch=main
```

更新時は、変更後にテストを実行し、GitHubの`main`へpushしてから、上記コマンドで再デプロイしてください。

## フィードバック・コントリビュート

不具合の報告、計算結果の誤り、機能の要望は [Issues](https://github.com/KenN46-bit/shooting-storage-calculator/issues) からお気軽にどうぞ。Pull Request も歓迎します。

1. リポジトリを fork し、作業用ブランチを作成します。
2. 変更後に `npm test` を実行し、すべてのテストが通ることを確認します。
3. 変更内容と理由を書いて Pull Request を送ってください。

外部パッケージを追加しない、ビルド不要の静的サイトという方針を保つ変更を優先します。

## ライセンス

[MIT License](LICENSE) で公開しています。
