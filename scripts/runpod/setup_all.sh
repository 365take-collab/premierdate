#!/bin/bash
# RunPod 全タスク用セットアップスクリプト

set -e

echo "🚀 プレミアデート RunPod一括実行パッケージ セットアップ"
echo "=========================================="
echo ""

# 作業ディレクトリ
WORK_DIR="/workspace"
cd $WORK_DIR

# ログディレクトリ作成
mkdir -p logs

echo "📦 1/5: pip更新..."
pip install --upgrade pip -q

echo "📦 2/5: Python依存関係インストール..."
pip install -q \
    playwright \
    openai \
    tiktoken \
    psycopg2-binary \
    python-dotenv \
    requests \
    beautifulsoup4 \
    lxml

echo "📦 3/5: Playwright Chromiumインストール..."
playwright install chromium
playwright install-deps chromium 2>/dev/null || true

echo "📦 4/5: Node.js確認..."
if ! command -v node &> /dev/null; then
    echo "  Node.jsをインストール中..."
    curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
    apt-get install -y nodejs
fi

echo "📦 5/5: 必要なファイル確認..."
REQUIRED_FILES=("restaurants.json")
for file in "${REQUIRED_FILES[@]}"; do
    if [ ! -f "$file" ]; then
        echo "  ⚠️  $file が見つかりません"
    else
        echo "  ✅ $file"
    fi
done

echo ""
echo "=========================================="
echo "✅ セットアップ完了!"
echo ""
echo "使い方:"
echo "  全タスク実行: bash run_all.sh"
echo "  個別実行:     python scrape_seats_runpod.py restaurants.json seat_results.json"
echo ""
echo "環境変数の設定を忘れずに:"
echo "  export DATABASE_URL='postgresql://...'"
echo "  export OPENAI_API_KEY='sk-...'  # LLMリライト用"
echo ""
