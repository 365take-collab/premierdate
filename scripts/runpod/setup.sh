#!/bin/bash
# RunPod セットアップスクリプト

echo "📦 依存関係インストール中..."

# pip更新
pip install --upgrade pip

# Playwright インストール
pip install playwright

# Chromiumインストール
playwright install chromium
playwright install-deps chromium

echo "✅ セットアップ完了!"
echo ""
echo "使い方:"
echo "  python scrape_seats_runpod.py restaurants.json seat_results.json"
echo ""
echo "途中から再開:"
echo "  python scrape_seats_runpod.py restaurants.json seat_results.json 100"
echo "  (100番目から開始)"
