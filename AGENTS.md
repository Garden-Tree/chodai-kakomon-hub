<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# main への Pull Request（リリース）

`main` へのマージは Vercel による本番リリースです。`develop` → `main` の PR を作るときは、必ず [docs/RELEASE.md](docs/RELEASE.md) の運用に従い、[.github/pull_request_template.md](.github/pull_request_template.md) の全項目を埋めてください。

- タイトルは利用者・管理者から見た主な変更を一言で書く（`Develop` などは不可）
- 「デプロイ前に必要な作業」（マイグレーション・環境変数・外部サービス設定・データの手作業）は、該当しない場合も「なし」と明記する
- 環境変数は名前だけを書き、値（パスワード・キー・トークン）は絶対に書かない
- マージは Merge commit で行い、マージ後に本番デプロイの成功と主要画面の表示を確認する


<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
