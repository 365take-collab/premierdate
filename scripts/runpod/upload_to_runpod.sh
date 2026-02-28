#!/bin/bash
# RunPodへファイルをアップロードするスクリプト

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
    echo "  bash upload_to_runpod.sh"
    echo ""
    echo "RunPodの接続情報は、RunPodダッシュボードで確認できます。"
    exit 1
fi

echo "🚀 RunPodへアップロード"
echo "========================================"
echo "ホスト: $RUNPOD_HOST:$RUNPOD_PORT"
echo ""

# スクリプトディレクトリ
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

# アップロードするファイル
FILES=(
    "setup_all.sh"
    "run_all.sh"
    "scrape_seats_runpod.py"
    "scrape_reviews_runpod.py"
    "llm_rewrite_runpod.py"
    "scrape_love_hotels_runpod.py"
    "collect_new_restaurants_runpod.py"
    "restaurants.json"
    "README.md"
)

echo "📤 アップロード中..."

for file in "${FILES[@]}"; do
    if [ -f "$SCRIPT_DIR/$file" ]; then
        echo "  $file"
        scp -P $RUNPOD_PORT "$SCRIPT_DIR/$file" "$RUNPOD_USER@$RUNPOD_HOST:/workspace/"
    else
        echo "  ⚠️  $file (見つかりません)"
    fi
done

echo ""
echo "✅ アップロード完了!"
echo ""
echo "次のステップ:"
echo "  1. RunPodに接続:"
echo "     ssh -p $RUNPOD_PORT $RUNPOD_USER@$RUNPOD_HOST"
echo ""
echo "  2. セットアップ実行:"
echo "     cd /workspace && bash setup_all.sh"
echo ""
echo "  3. 環境変数設定:"
echo "     export DATABASE_URL='postgresql://...'"
echo "     export OPENAI_API_KEY='sk-...'  # LLMリライト用"
echo ""
echo "  4. 全タスク実行:"
echo "     bash run_all.sh"
echo ""
echo "  5. 結果ダウンロード（ローカルで実行）:"
echo "     scp -P $RUNPOD_PORT $RUNPOD_USER@$RUNPOD_HOST:/workspace/*.json ./"
