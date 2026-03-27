日本語で返答する。

## 共通ルール
/Users/kawamuratakeshi/.shared-agent-rules/SHARED-RULES.md の内容に従うこと。

## プロジェクト固有
- プロジェクト名: premier-date
- 技術スタック: Next.js 16 + TypeScript
- メインDB: N/A（手動設定要）

## Repo Layout

- .env.example
- .git/
- .gitignore
- .next/
- 404エラー_対処法.md
- API動作確認結果.md
- README.md
- Stripe_APIキー取得手順.md
- Stripe実装完了_セットアップ手順.md
- Stripe決済機能実装計画.md
- Stripe環境変数設定ガイド.md
- Supabaseプロジェクト状態確認方法.md
- UTAGE_SETUP.md
- Vercelドメイン設定_手動実行手順.md
- Vercelドメイン設定_自動実行スクリプト.md
- Vercel環境変数設定_手順.md
- WORKING_PLAN.md
- check_domain.sh
- debug-html/
- debug-search.png
- eslint.config.mjs
- import-reviews-20251229-005535.log
- import-reviews-20251229-010019.log
- import-reviews-log.txt
- next-env.d.ts
- next.config.ts
- node_modules/
- package-lock.json
- package.json
- postcss.config.mjs
- prisma/
- prisma.config.ts
- public/
- restaurants.json
- scrape_log.txt
- scrape_v2_log.txt
- screenshots/
- scripts/
- seat_results.json
- src/
- test_famous.json
- test_famous_results.json
- test_famous_seat_results.json
- test_restaurants.json
- test_results.json
- test_v2_results.json
- tests/
- tsconfig.json
- tsconfig.tsbuildinfo
- update-addresses-full.log
- update-addresses.log
- お名前.com_クイックスタート.md
- お名前.com_ドメイン設定手順_premierdate.jp.md
- シードスクリプトの実行方法.md
- セットアップチェックリスト.md
- デプロイ再実行_手順.md
- データベースセットアップ_手順書.md
- データベースセットアップ完了.md
- データベース接続確認方法.md
- ドメイン反映状況_確認結果.md
- ドメイン実装手順_premierdate.jp.md
- ドメイン設定_クイックスタート.md
- ドメイン設定_最終確認.md
- ドメイン設定_次のステップ.md
- マーケティングファネル設計書.md
- ランキング機能_マネタイズ視点_不足機能.md
- ランキング機能_不足機能リスト.md
- ランキング表示戦略_4-6位_分析.md
- ランキング部分開放_課金促進戦略.md
- ランキング閲覧制限リセット方法.md
- 今すぐやるべきこと.md
- 住所・緯度経度取得_作業手順.md
- 作業選択肢.md
- 初期データ投入手順.md
- 制限機能と課金機能の実装計画.md
- 外部レビュー取り込み手順.md
- 接続URLの取得方法.md
- 接続URL再取得手順.md
- 接続URL取得_最終確認.md
- 接続エラー_トラブルシューティング.md
- 接続問題_詳細確認.md
- 接続問題の代替案.md
- 接続方式の切り替え手順.md
- 接続確認_手動テスト.md
- 接続設定の確認手順.md
- 既存レビューリライト手順.md
- 東京カレンダーデータ投入手順.md
- 次のステップ_作業計画.md
- 現在の進捗状況.md
- 進捗確認方法.md
- 開発サーバー動作確認チェックリスト.md
- 開発サーバー起動確認.md
- 開発作業_実装状況と次のステップ.md
- 開発環境セットアップ完了.md

## Build / Test / Lint Commands

- build: npm run build
- test: # TODO: 手動設定要
- lint: npm run lint
- typecheck: # TODO: 手動設定要

## Review guidelines

### Scope: blocking issues only
- Do NOT flag naming, formatting, missing comments, or stylistic preferences
- Only flag issues that cause security vulnerabilities, data loss, or production outages

### Prohibited patterns (always flag)
- Hardcoded return values (dictionary/map lookup instead of real logic)
- Stub implementations (returning null, empty arrays, or placeholder data)
- Test-only branches (if/switch handling only known test case values)
- Excessive type casting (`as any`, `as never`, `as unknown`)
- Committed `it.skip()` or `it.only()`
- Assertion removal or weakening
- Coverage threshold reduction
- Adding `continue-on-error: true`

### Security checks (always flag)
- Missing input validation (SQL injection, XSS, command injection)
- Missing authentication or authorization checks
- Hardcoded secrets (API keys, tokens, passwords)
- Missing Supabase RLS policies on new tables

### Project conventions (flag if violated)
- Import paths must use `@/` prefix (TypeScript/Next.js projects)
- API endpoints must apply authentication middleware
- Type definitions must match between API and frontend
- Python projects: type hints required on public functions

## Done-When

- lint通過

## Constraints

### Codex担当範囲
- scripts/ ... 自動化スクリプト
- テスト全般

### Codexが編集しないファイル（参照のみ可）
以下はClaude Codeの担当。Codexは読み取り参照のみ:
- *.css, *.scss ... スタイルシート
