#!/bin/bash
# RunPod 全タスク一括実行スクリプト

set -e

WORK_DIR="/workspace"
cd $WORK_DIR

LOG_DIR="logs"
mkdir -p $LOG_DIR

TIMESTAMP=$(date +%Y%m%d_%H%M%S)

echo "🚀 プレミアデート RunPod一括実行"
echo "=========================================="
echo "開始時刻: $(date)"
echo ""

# 入力ファイル確認
if [ ! -f "restaurants.json" ]; then
    echo "❌ restaurants.json が見つかりません"
    exit 1
fi

RESTAURANT_COUNT=$(python -c "import json; print(len(json.load(open('restaurants.json'))))")
echo "📊 対象店舗数: $RESTAURANT_COUNT 件"
echo ""

# ========================================
# Task 1: 席情報一括取得
# ========================================
echo "=========================================="
echo "📋 Task 1/5: 席情報一括取得"
echo "=========================================="
START_TIME=$(date +%s)

if [ -f "seat_results.json" ]; then
    EXISTING=$(python -c "import json; print(len(json.load(open('seat_results.json'))))" 2>/dev/null || echo "0")
    echo "  既存結果: $EXISTING 件（途中から再開）"
fi

python scrape_seats_runpod.py restaurants.json seat_results.json 2>&1 | tee $LOG_DIR/seats_$TIMESTAMP.log

END_TIME=$(date +%s)
echo "  完了! 所要時間: $((END_TIME - START_TIME))秒"
echo ""

# ========================================
# Task 2: レビュー大量取り込み
# ========================================
echo "=========================================="
echo "📋 Task 2/5: レビュー大量取り込み"
echo "=========================================="
START_TIME=$(date +%s)

if [ -f "review_results.json" ]; then
    EXISTING=$(python -c "import json; print(len(json.load(open('review_results.json'))))" 2>/dev/null || echo "0")
    echo "  既存結果: $EXISTING 件（途中から再開）"
fi

python scrape_reviews_runpod.py restaurants.json review_results.json 2>&1 | tee $LOG_DIR/reviews_$TIMESTAMP.log

END_TIME=$(date +%s)
echo "  完了! 所要時間: $((END_TIME - START_TIME))秒"
echo ""

# ========================================
# Task 3: LLMリライト
# ========================================
echo "=========================================="
echo "📋 Task 3/5: LLMリライト"
echo "=========================================="

if [ -z "$OPENAI_API_KEY" ]; then
    echo "  ⚠️  OPENAI_API_KEY が設定されていません。スキップします。"
else
    START_TIME=$(date +%s)
    
    python llm_rewrite_runpod.py review_results.json rewritten_reviews.json 2>&1 | tee $LOG_DIR/rewrite_$TIMESTAMP.log
    
    END_TIME=$(date +%s)
    echo "  完了! 所要時間: $((END_TIME - START_TIME))秒"
fi
echo ""

# ========================================
# Task 4: ラブホテル情報更新
# ========================================
echo "=========================================="
echo "📋 Task 4/5: ラブホテル情報更新"
echo "=========================================="
START_TIME=$(date +%s)

python scrape_love_hotels_runpod.py love_hotels.json 2>&1 | tee $LOG_DIR/love_hotels_$TIMESTAMP.log

END_TIME=$(date +%s)
echo "  完了! 所要時間: $((END_TIME - START_TIME))秒"
echo ""

# ========================================
# Task 5: 新店舗データ収集
# ========================================
echo "=========================================="
echo "📋 Task 5/5: 新店舗データ収集"
echo "=========================================="
START_TIME=$(date +%s)

python collect_new_restaurants_runpod.py new_restaurants.json 2>&1 | tee $LOG_DIR/new_restaurants_$TIMESTAMP.log

END_TIME=$(date +%s)
echo "  完了! 所要時間: $((END_TIME - START_TIME))秒"
echo ""

# ========================================
# 完了サマリー
# ========================================
echo "=========================================="
echo "✅ 全タスク完了!"
echo "=========================================="
echo "終了時刻: $(date)"
echo ""
echo "📊 出力ファイル:"
for file in seat_results.json review_results.json rewritten_reviews.json love_hotels.json new_restaurants.json; do
    if [ -f "$file" ]; then
        COUNT=$(python -c "import json; print(len(json.load(open('$file'))))" 2>/dev/null || echo "?")
        SIZE=$(ls -lh "$file" | awk '{print $5}')
        echo "  ✅ $file ($COUNT件, $SIZE)"
    else
        echo "  ⚠️  $file (未生成)"
    fi
done
echo ""
echo "📁 ログ: $LOG_DIR/"
echo ""
echo "次のステップ: 結果をローカルにダウンロードしてDBにインポート"
echo "  scp runpod:/workspace/*.json ./"
