#!/usr/bin/env python3
"""
RunPod用 LLMリライトスクリプト
OpenAI GPTでレビューを高品質リライト
"""

import json
import sys
import os
import time
from openai import OpenAI

def rewrite_with_llm(client, review_text, restaurant_name):
    """OpenAI GPTでレビューをリライト"""
    
    prompt = f"""以下のレストランレビューを、デートに役立つ視点でリライトしてください。

【ルール】
1. 元の情報は必ず保持する
2. デートに関連する観点を強調する：
   - 雰囲気（静か？賑やか？落ち着いた？）
   - 席の距離感（近い？プライベート感？カウンター？個室？）
   - 店員さんの対応
   - 会話のしやすさ
3. 自然な日本語で、口コミらしい文体にする
4. 200文字以内に収める
5. 絵文字は使わない

【店舗名】
{restaurant_name}

【元のレビュー】
{review_text}

【リライト後】"""

    try:
        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {"role": "system", "content": "あなたはデート向けレストランレビューのライターです。"},
                {"role": "user", "content": prompt}
            ],
            max_tokens=300,
            temperature=0.7
        )
        
        return response.choices[0].message.content.strip()
    
    except Exception as e:
        print(f"    ⚠️ LLMエラー: {e}")
        return None

def main():
    input_file = sys.argv[1] if len(sys.argv) > 1 else 'review_results.json'
    output_file = sys.argv[2] if len(sys.argv) > 2 else 'rewritten_reviews.json'
    
    # OpenAI APIキー確認
    api_key = os.environ.get('OPENAI_API_KEY')
    if not api_key:
        print("❌ OPENAI_API_KEY が設定されていません")
        print("   export OPENAI_API_KEY='sk-...'")
        sys.exit(1)
    
    client = OpenAI(api_key=api_key)
    
    print(f"📖 レビューファイル読み込み: {input_file}")
    with open(input_file, 'r', encoding='utf-8') as f:
        data = json.load(f)
    
    # レビュー数をカウント
    total_reviews = sum(len(r.get('reviews', [])) for r in data)
    print(f"   対象レビュー: {total_reviews}件")
    
    # 既存結果読み込み
    results = []
    processed_keys = set()
    try:
        with open(output_file, 'r', encoding='utf-8') as f:
            results = json.load(f)
            for r in results:
                for review in r.get('reviews', []):
                    key = f"{r['restaurant_id']}_{review.get('original_text', '')[:50]}"
                    processed_keys.add(key)
        print(f"   既存結果: {len(results)}件")
    except:
        pass
    
    print("\n🚀 LLMリライト開始...\n")
    
    rewritten_count = 0
    error_count = 0
    
    for i, restaurant in enumerate(data):
        restaurant_id = restaurant['restaurant_id']
        restaurant_name = restaurant['restaurant_name']
        reviews = restaurant.get('reviews', [])
        
        if not reviews:
            continue
        
        print(f"[{i+1}/{len(data)}] {restaurant_name} ({len(reviews)}件)")
        
        result_reviews = []
        
        for j, review in enumerate(reviews):
            original_text = review.get('text', review.get('text_rewritten', ''))
            key = f"{restaurant_id}_{original_text[:50]}"
            
            if key in processed_keys:
                continue
            
            print(f"  [{j+1}/{len(reviews)}] リライト中...")
            
            rewritten = rewrite_with_llm(client, original_text, restaurant_name)
            
            if rewritten:
                result_reviews.append({
                    'original_text': original_text,
                    'rewritten_text': rewritten,
                    'rating': review.get('rating', 4),
                    'date': review.get('date')
                })
                rewritten_count += 1
                print(f"    ✅ 完了")
            else:
                error_count += 1
                print(f"    ❌ 失敗")
            
            # レート制限対策
            time.sleep(0.5)
        
        if result_reviews:
            # 既存のレストランを更新または追加
            found = False
            for r in results:
                if r['restaurant_id'] == restaurant_id:
                    r['reviews'].extend(result_reviews)
                    found = True
                    break
            
            if not found:
                results.append({
                    'restaurant_id': restaurant_id,
                    'restaurant_name': restaurant_name,
                    'tabelog_url': restaurant.get('tabelog_url'),
                    'reviews': result_reviews
                })
        
        # 途中保存
        if (i + 1) % 10 == 0:
            with open(output_file, 'w', encoding='utf-8') as f:
                json.dump(results, f, ensure_ascii=False, indent=2)
            print(f"\n💾 途中保存: {i+1}/{len(data)}, リライト: {rewritten_count}, エラー: {error_count}\n")
    
    # 最終保存
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(results, f, ensure_ascii=False, indent=2)
    
    print(f"\n✅ 完了!")
    print(f"   リライト成功: {rewritten_count}件")
    print(f"   エラー: {error_count}件")
    print(f"   出力: {output_file}")

if __name__ == '__main__':
    main()
