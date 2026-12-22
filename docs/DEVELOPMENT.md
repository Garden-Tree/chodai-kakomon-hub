# 開発者向けガイド (Development Guide)

本ドキュメントでは、このプロジェクトのディレクトリ構造、および採用している主要ライブラリ・技術とその目的について解説します。

## ディレクトリ構造

本プロジェクトは Next.js (App Router) ベースで構成されています。

```text
src/
├── app/                  # Next.js App Routerのルーティングディレクトリ
│   ├── (auth)/           # 認証機能に関連するページ（ログインしているかどうかなど）
│   ├── (public)/         # 未ログインでもアクセス可能な公開ページ群
│   ├── actions/          # Server Actions（サーバー側で実行されるデータ処理処理）
│   ├── api/              # API Routes
│   ├── auth/             # 認証関連（メールスキャナー対策の確認用クッションページ /auth/confirm など）
│   ├── login-common/     # ログイン画面などの共通ページ
│   ├── favicon.ico
│   ├── globals.css       # グローバルなCSS設定（Tailwindのエントリー含む）
│   └── layout.tsx        # アプリケーション全体のレイアウト
├── components/           # UIコンポーネント用ディレクトリ
│   └── ui/               # shadcn/uiで提供される汎用UIコンポーネント群群
├── lib/                  # 汎用的なユーティリティや各サービスのクライアント初期化設定
│   ├── supabase/         # Supabaseのクライアント関連（SSRやクライアントなど各種環境向け）
│   ├── prisma.ts         # Prismaのグローバルクライアントのインスタンス化
│   ├── supabase.ts       # Supabaseの共通関数・設定
│   └── utils.ts          # Tailwindのクラスマージなど、汎用的なヘルパー関数
└── proxy.ts              # Next.jsの代理(Proxy)構成（セッション管理や動的なルート保護を担当。※旧middleware.ts）
```

*(その他ルートディレクトリに関する重要項目)*
- `prisma/`: データベースのスキーマ定義(`schema.prisma`)やマイグレーションファイル、シード用SQL(`seed.sql`)などが配置されます。
- `docs/`: 本ドキュメントをはじめとする、開発者向けの情報を取りまとめます。

---

## 主要ライブラリとその導入目的

本プロジェクトでは型安全性、開発の生産性、および保守性を重視して以下の技術スタックを採用しています。

### 1. フレームワーク・UI関連
- **Next.js (v16)**:
  App Router を活用してルーティング、API、およびServer Actionsを統合的に管理します。React Server Components(RSC)を利用しパフォーマンスやSEOを最適化します。
- **React (v19)**:
  最新バージョンのReact機能を使用しています。
- **Tailwind CSS (v4)**:
  ユーティリティファーストのCSSフレームワークで、迅速かつ一貫性のあるスタイリングを提供するために使用しています。
- **shadcn/ui (関連: `lucide-react`, `clsx`, `tailwind-merge`, `@base-ui/react`)**:
  npmパッケージとしてインストールするUIライブラリではなく、直接ソースコードとしてプロジェクトにコンポーネントを取り込む形式（headlessベース）のUIコンポーネント集です。ブラックボックス化を防ぎつつデザインを細かくカスタマイズするために導入しています。

### 2. データベースアクセス (ORM)
- **Prisma (`@prisma/client`, `@prisma/adapter-pg`)**:
  TypeScriptとの親和性が非常に高く、型安全にデータベースへアクセスするためのORM(Object Relational Mapper)です。データベースのマイグレーション管理も担います。
- **pg**:
  PostgreSQLに直接接続するためのNode.js用ネイティブドライバーです。`@prisma/adapter-pg` と併用し、Next.js環境で安定してPostgreSQLへアクセスするために利用しています。

### 3. 認証・バックエンド系サービス (BaaS)
- **Supabase (`@supabase/supabase-js`, `@supabase/ssr`)**:
  認証系(Auth機能)を安全かつ容易に組み込む目的で導入しています。`@supabase/ssr` を使うことで、Next.jsのServer Components側でもセッション判定を確実に行い、よりセキュアな設計にしています。

### 4. フォーム処理・バリデーション
- **React Hook Form (`react-hook-form`)**:
  ログインフォームや投稿フォームなど、複雑なフォームの状態管理を少ないレンダリングで高速に行うために導入しています。
- **Zod (`zod`, `@hookform/resolvers`)**:
  型安全なスキーマベースのバリデーションライブラリです。React Hook Formと連携し、ユーザー入力のバリデーションルールを宣言的に定義して不正な値の混入を防ぐ目的で導入しています。

---

## 環境変数の説明

プロジェクトルートに `.env.local` を作成し、以下の変数を設定してください。

| 環境変数名 | 説明 |
|---|---|
| `DATABASE_URL` | PrismaがDB接続に使うURL。Supabaseを使う場合はTransaction Pooler (port 6543) のURLを使用 |
| `DIRECT_URL` | マイグレーション時など直接DBへ接続するURL。Supabaseを使う場合はSession Pooler (port 5432) のURLを使用 |
| `NEXT_PUBLIC_SUPABASE_URL` | SupabaseプロジェクトのURL（公開可） |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabaseの匿名キー（公開可、RLSで保護） |
| `SUPABASE_SERVICE_ROLE_KEY` | **必須**。Supabaseのサービスロールキー（サーバー専用）。ダウンロード用Signed URLの発行、アップロード済みファイルの存在確認・削除に使用。RLSをバイパスできるため絶対に公開しないこと |
| `SITE_COMMON_PASSWORD` | **必須**。サイト閲覧用の学内共通簡易パスワード。未設定、またはプレースホルダー値 `your_common_password_here` のままだとエラーになるため、推測されにくい値を設定すること |
| `ADMIN_EMAILS` | 任意。管理者のメールアドレス（カンマ区切り、大文字小文字は区別しない）。該当ユーザーは `/admin/reports` で通報の確認、過去問の非公開化・公開復帰・削除ができる。未設定の場合は管理者なし |
| `CRON_SECRET` | 任意（推奨）。`vercel.json` の Cron が毎日呼ぶ `/api/cron/keepalive`（Supabase 無料プランの自動停止を防ぐため DB と Storage に軽くアクセスする）の認証に使う。Vercel に設定すると `Authorization: Bearer <値>` 付きで呼ばれ、それ以外のリクエストは 401 になる |
| `DISCORD_WEBHOOK_URL` | 任意。通報があったときに通知する Discord の Webhook URL。未設定なら通知しない。URL を知っていれば誰でも投稿できるため、秘密情報として扱うこと |

> [!CAUTION]
> `.env.local` は `.gitignore` によって除外されており、絶対にコミットしないでください。

---

## 開発用コマンド

```bash
# 開発サーバーの起動 (http://localhost:3000)
npm run dev

# 本番ビルド
npm run build

# 本番サーバーの起動 (ビルド後)
npm run start

# Lintの実行
npm run lint

# 自動テストの実行（PR ごとに GitHub Actions でも実行される）
npm test

# DBスキーマをデータベースへ反映（開発時向け・マイグレーション記録なし）
npx prisma db push

# マイグレーションを作成して適用
npx prisma migrate dev --name <マイグレーション名>

# Prismaクライアントの手動生成
npx prisma generate

# Prisma Studioの起動（DBのGUI）
npx prisma studio

# 本番DBへ未適用マイグレーションを適用
npx prisma migrate deploy

# Storage の孤児ファイル（Exam から参照されていないファイル）を一覧表示（dry run）
node --env-file=.env scripts/cleanup-orphan-files.mjs

# 孤児ファイルを削除
node --env-file=.env scripts/cleanup-orphan-files.mjs --delete
```

---

## リリース（develop → main）

`main` へのマージで Vercel が本番にデプロイします。PR の本文をリリースノートとして書く運用です。詳しくは [RELEASE.md](./RELEASE.md) を参照してください。

---

## アーキテクチャの設計方針

### 認証フロー

本プロジェクトでは Supabase Auth を採用し、Next.js の App Router (Server Components) と安全に統合するために `@supabase/ssr` を利用しています。

```
ブラウザ → [proxy.ts] → Server Component / API Route
           (セッション確認)             (Supabaseからセッション取得)
```

1. **セッション管理**: `proxy.ts` がリクエストを受け取り、未認証時はリダイレクトさせつつSupabaseのセッションクッキーを監視します。
2. **マジックリンク認証（スキャナー対策）**: 大学のメールセキュリティ（Safe Links等）によるトークンの自動消費を防ぐため、メール内のリンクは一度クライアント側のクッションページ (`/auth/confirm`) へ遷移する設計になっています。
3. **安全な検証**: クッションページでユーザーが「ログイン完了」ボタンを押すことで初めて `token_hash` が検証され、完了後に自動的にアップロード画面等へ遷移します。
4. **セキュアな設計**: サーバーサイド (`@supabase/ssr`) でもクッキー経由で確実にセッションを確認し、各ページを保護しています。

### データベース構成 (Prisma + pg)

Supabase の場合、接続には**コネクションプーラー (Transaction Pooler)** 経由と**直接接続 (Session Pooler)** の2種類が存在します。

| 用途 | 接続方法 | 環境変数 |
|---|---|---|
| アプリケーションからのクエリ | Transaction Pooler (port 6543) | `DATABASE_URL` |
| DBマイグレーション実行時 | 直接接続 (port 5432) | `DIRECT_URL` |

Prisma の `@prisma/adapter-pg` を利用することで Node.js の `pg` ドライバーを通じて接続し、サーバーレス環境（Vercel等）でのコネクション管理問題を回避しています。
