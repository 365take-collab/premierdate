#!/usr/bin/env python3
"""
RunPod実行結果をデータベースにインポートするスクリプト
ローカルで実行
"""

import json
import sys
import os

# 使用方法を表示
def show_usage():
    print("""
RunPod実行結果インポートスクリプト

使用方法:
  python import_results_to_db.py <結果タイプ> <ファイルパス>

結果タイプ:
  seats      - 席情報（seat_results.json）
  reviews    - レビュー（rewritten_reviews.json）
  hotels     - ラブホテル（love_hotels.json）
  restaurants - 新店舗（new_restaurants.json）

例:
  python import_results_to_db.py seats seat_results.json
  python import_results_to_db.py reviews rewritten_reviews.json

注意:
  - このスクリプトはローカル（premier-dateフォルダ内）で実行してください
  - DATABASE_URLが設定されている必要があります
  - npx tsx でTypeScriptスクリプトを実行します
""")

def import_seats(file_path):
    """席情報をインポート"""
    print(f"📥 席情報インポート: {file_path}")
    
    # 既存のimport-seat-results.tsを使用
    os.system(f'npx tsx scripts/import-seat-results.ts {file_path}')

def import_reviews(file_path):
    """レビューをインポート"""
    print(f"📥 レビューインポート: {file_path}")
    
    with open(file_path, 'r', encoding='utf-8') as f:
        data = json.load(f)
    
    total_reviews = sum(len(r.get('reviews', [])) for r in data)
    print(f"   対象: {len(data)}店舗, {total_reviews}件のレビュー")
    
    # インポート用のSQLを生成
    sql_file = 'import_reviews.sql'
    with open(sql_file, 'w', encoding='utf-8') as f:
        for restaurant in data:
            restaurant_id = restaurant['restaurant_id']
            for review in restaurant.get('reviews', []):
                text = review.get('rewritten_text', review.get('text', ''))
                text = text.replace("'", "''")  # SQLエスケープ
                rating = review.get('rating', 4)
                date = review.get('date', 'NOW()')
                
                f.write(f"""
INSERT INTO reviews (id, restaurant_id, rating, date_appropriateness, review_text, is_anonymous, created_at, updated_at)
VALUES (
    gen_random_uuid(),
    '{restaurant_id}',
    {rating},
    {rating},
    '{text}',
    true,
    {f"'{date}'" if date != 'NOW()' else 'NOW()'},
    NOW()
)
ON CONFLICT DO NOTHING;
""")
    
    print(f"   SQL生成: {sql_file}")
    print(f"   実行: psql $DATABASE_URL -f {sql_file}")

def import_hotels(file_path):
    """ラブホテル情報をインポート"""
    print(f"📥 ラブホテルインポート: {file_path}")
    
    with open(file_path, 'r', encoding='utf-8') as f:
        hotels = json.load(f)
    
    print(f"   対象: {len(hotels)}件")
    
    # JSONファイルを scripts/love-hotels.json にコピー
    output_path = 'scripts/love-hotels.json'
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(hotels, f, ensure_ascii=False, indent=2)
    
    print(f"   出力: {output_path}")
    print(f"   次のステップ: collect-tokyo-calendar-restaurants.ts を実行")

def import_restaurants(file_path):
    """新店舗をインポート"""
    print(f"📥 新店舗インポート: {file_path}")
    
    with open(file_path, 'r', encoding='utf-8') as f:
        restaurants = json.load(f)
    
    print(f"   対象: {len(restaurants)}件")
    
    # インポート用のSQLを生成
    sql_file = 'import_restaurants.sql'
    with open(sql_file, 'w', encoding='utf-8') as f:
        for r in restaurants:
            name = r['name'].replace("'", "''")
            address = r.get('address', '').replace("'", "''")
            area = r.get('area', '東京').replace("'", "''")
            description = r.get('description', '').replace("'", "''")
            
            f.write(f"""
INSERT INTO restaurants (
    id, name, area, address, price_range, 
    latitude, longitude, is_active, created_at, updated_at
)
VALUES (
    gen_random_uuid(),
    '{name}',
    '{area}',
    '{address}',
    'BETWEEN_5000_10000',
    35.6762 + (random() - 0.5) * 0.1,
    139.6503 + (random() - 0.5) * 0.1,
    true,
    NOW(),
    NOW()
)
ON CONFLICT DO NOTHING;
""")
    
    print(f"   SQL生成: {sql_file}")
    print(f"   実行: psql $DATABASE_URL -f {sql_file}")
    print(f"   注意: 緯度経度は仮の値です。geocode-addresses.ts で更新してください。")

def main():
    if len(sys.argv) < 3:
        show_usage()
        sys.exit(1)
    
    result_type = sys.argv[1]
    file_path = sys.argv[2]
    
    if not os.path.exists(file_path):
        print(f"❌ ファイルが見つかりません: {file_path}")
        sys.exit(1)
    
    if result_type == 'seats':
        import_seats(file_path)
    elif result_type == 'reviews':
        import_reviews(file_path)
    elif result_type == 'hotels':
        import_hotels(file_path)
    elif result_type == 'restaurants':
        import_restaurants(file_path)
    else:
        print(f"❌ 不明な結果タイプ: {result_type}")
        show_usage()
        sys.exit(1)

if __name__ == '__main__':
    main()
