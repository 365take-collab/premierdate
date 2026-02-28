#!/bin/bash
# RunPodから結果をダウンロードするスクリプト

set -e

# RunPodの接続情報（環境変数で設定）
RUNPOD_HOST="${RUNPOD_HOST:-}"
RUNPOD_PORT="${RUNPOD_PORT:-22}"
RUNPOD_USER="${RUNPOD_USER:-root}"

if [ -z "$RUNPOD_HOST" ]; then
    echo "❌ RUNPOD_HOST が設定されていません"
    echo ""
    echo "使い方:"
    echo "  export RUNPOD_HOST='xxx.runpod.io'"
    echo "  export RUNPOD_PORT='12345'"
    echo "  bash download_from_runpod.sh"
    exit 1
fi

echo "📥 RunPodから結果ダウンロード"
echo "========================================"
echo "ホスト: $RUNPOD_HOST:$RUNPOD_PORT"
echo ""

# スクリプトディレクトリ
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

# ダウンロード先
OUTPUT_DIR="$SCRIPT_DIR/results_$(date +%Y%m%d_%H%M%S)"
mkdir -p "$OUTPUT_DIR"

# ダウンロードするファイル
FILES=(
    "seat_results.json"
    "review_results.json"
    "rewritten_reviews.json"
    "love_hotels.json"
    "new_restaurants.json"
)

echo "📥 ダウンロード中..."
echo "   出力先: $OUTPUT_DIR"
echo ""

for file in "${FILES[@]}"; do
    echo "  $file"
    scp -P $RUNPOD_PORT "$RUNPOD_USER@$RUNPOD_HOST:/workspace/$file" "$OUTPUT_DIR/" 2>/dev/null || echo "    (見つかりません)"
done

# ログもダウンロード
echo ""
echo "  logs/ (ログファイル)"
scp -r -P $RUNPOD_PORT "$RUNPOD_USER@$RUNPOD_HOST:/workspace/logs" "$OUTPUT_DIR/" 2>/dev/null || echo "    (見つかりません)"

echo ""
echo "✅ ダウンロード完了!"
echo ""
echo "📊 ダウンロードしたファイル:"
ls -lh "$OUTPUT_DIR"/*.json 2>/dev/null || echo "  (なし)"
echo ""

# サマリー表示
echo "📊 データサマリー:"
for file in "${FILES[@]}"; do
    if [ -f "$OUTPUT_DIR/$file" ]; then
        COUNT=$(python3 -c "import json; print(len(json.load(open('$OUTPUT_DIR/$file'))))" 2>/dev/null || echo "?")
        SIZE=$(ls -lh "$OUTPUT_DIR/$file" | awk '{print $5}')
        echo "  $file: $COUNT件 ($SIZE)"
    fi
done

echo ""
echo "次のステップ:"
echo "  cd $OUTPUT_DIR"
echo "  python ../import_results_to_db.py seats seat_results.json"
echo "  python ../import_results_to_db.py reviews rewritten_reviews.json"
