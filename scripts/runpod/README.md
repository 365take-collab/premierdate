# 🚀 プレミアデート RunPod一括実行パッケージ

RunPodで実行できる全タスクをまとめたパッケージです。

## 📦 含まれるタスク

| # | タスク | 説明 | 所要時間 |
|---|--------|------|---------|
| 1 | 席情報一括取得 | 全店舗の席情報（カウンター、個室）を取得 | 4-8時間 |
| 2 | レビュー大量取り込み | 全店舗のデート関連レビューを収集 | 12-24時間 |
| 3 | LLMリライト | OpenAI GPTで高品質リライト | 2-4時間 |
| 4 | ラブホテル情報更新 | 最新のラブホテル情報を収集 | 1-2時間 |
| 5 | 新店舗データ収集 | 東京カレンダー等から新店舗を追加 | 2-4時間 |

## 🔧 セットアップ

```bash
# 1. RunPodでGPUインスタンスを起動
#    推奨: RTX 4090 ($0.44/h) または A40 ($0.79/h)

# 2. このフォルダをアップロード
scp -r premier-date/scripts/runpod/* runpod:/workspace/

# 3. 環境変数を設定
export DATABASE_URL="postgresql://..."
export OPENAI_API_KEY="sk-..."  # LLMリライト用

# 4. セットアップ実行
bash setup_all.sh
```

## 🚀 実行方法

### 全タスク一括実行
```bash
bash run_all.sh
```

### 個別実行
```bash
# 席情報のみ
python scrape_seats_runpod.py restaurants.json seat_results.json

# レビュー取り込みのみ
python scrape_reviews_runpod.py restaurants.json review_results.json

# LLMリライトのみ
python llm_rewrite_runpod.py reviews_to_rewrite.json rewritten_reviews.json

# ラブホテル情報
python scrape_love_hotels_runpod.py love_hotels.json

# 新店舗収集
python collect_new_restaurants_runpod.py new_restaurants.json
```

## 📊 出力ファイル

- `seat_results.json` - 席情報
- `review_results.json` - 収集したレビュー
- `rewritten_reviews.json` - リライト済みレビュー
- `love_hotels.json` - ラブホテル情報
- `new_restaurants.json` - 新店舗データ

## 💡 Tips

- 途中で止まった場合は、同じコマンドを再実行すれば途中から再開
- 10件ごとに自動保存されるので、途中経過も確認可能
- ログは `logs/` フォルダに保存

## 📈 推定コスト

- RTX 4090: $0.44/h
- 全タスク実行: 約20-40時間
- **合計: $10-20程度**
