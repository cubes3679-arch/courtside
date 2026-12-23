# コートサイド｜北陵高校バスケ部

高校バスケットボール部を育成し、全国制覇を目指すブラウザゲーム。ChatGPT Sites 版 v27（2026-12-06）からソースと画像・音声を移行し、v28でスキル発揮表示、v29でホーム整理とチュートリアルを追加した版。

- 公開: GitHub Pages の main ブランチ、ルートディレクトリ
- ビルド不要。HTML / CSS / JavaScript の静的サイト
- ローカル確認: `python3 -m http.server 8000` をリポジトリのルートで実行し http://localhost:8000/ を開く

## 更新方法
Muse、ChatGPT、その他の開発支援AIにこのリポジトリを指定し、AGENTS.md を読んでから改善を指示する。
変更後は動作・セーブ互換性を確認して main にコミットする。GitHub Pages のデプロイが成功したら公開ページに反映される。

## セーブ移行
旧サイトの「☰」→「セーブを書き出す」で JSON を保存する。
新サイトの「☰」→「セーブを復元」で JSON を選択する。URLが変わるためブラウザ内の保存は自動移行されない。セーブデータをリポジトリにコミットしないこと。

## 主なファイル
| ファイル | 役割 |
|---|---|
| index.html / style.css / season.css | 画面構成・デザイン |
| game.js | ゲーム進行、選手育成、試合、セーブ |
| court.js | コート描画・試合演出 |
| season.js / national.js | シーズン・全国大会 |
| coach.js / clutch.js / story.js / legacy.js | コーチ、試合の重要局面、イベント、世代交代 |
| names.js | 選手名 |
| layout.js / playback.js / install.js | レイアウト、音声、インストール |
| sw.js / manifest.webmanifest | キャッシュ/PWA |
| faces*.webp / team.webp / music/ | 画像・BGM |

元のChatGPT Sitesは別の公開先であり、GitHub版の更新は元サイトには自動反映されない。
