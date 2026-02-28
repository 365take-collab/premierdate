#!/usr/bin/env python3
"""
RunPod用 レビュー大量取り込みスクリプト
食べログからデート関連レビューを収集
"""

import json
import time
import random
import re
import sys
from urllib.parse import urlencode
from playwright.sync_api import sync_playwright

# デート関連キーワード
DATE_KEYWORDS = [
    'デート', 'カップル', '記念日', '誕生日', '二人', '恋人', 
    '彼女', '彼氏', '特別な日', '記念', '特別', 'ロマンチック',
    '横並び', 'カウンター', '個室', '静か', '落ち着'
]

def is_date_related(text):
    """デート関連レビューかチェック"""
    return any(keyword in text for keyword in DATE_KEYWORDS)

def normalize(s):
    return s.replace(' ', '').replace('　', '').lower()

def extract_ward_city(addr):
    """住所から区/市を抽出"""
    a = addr.replace(' ', '').replace('　', '')
    m = re.search(r'[^0-9]{1,10}(区|市|町|村)', a)
    return m.group(0) if m else None

def calc_address_score(db_addr, tabelog_addr, area):
    """住所の一致度を計算"""
    db = normalize(db_addr)
    tb = normalize(tabelog_addr)
    area_n = normalize(area)
    
    score = 0
    
    ward_city = extract_ward_city(db_addr)
    if ward_city and normalize(ward_city) in tb:
        score += 70
    
    if area_n and area_n in tb:
        score += 20
    
    for pref in ['東京都', '神奈川県', '埼玉県', '千葉県', '大阪府']:
        if pref in db and normalize(pref) in tb:
            score += 10
            break
    
    return score

def search_tabelog_via_google(page, context, name, area, address):
    """Google検索で食べログURLを探す"""
    core_name = re.sub(r'\s*(本店|銀座店|渋谷店|新宿店|上野店|池袋店|六本木店|赤坂店|恵比寿店|表参道店)\s*$', '', name)
    core_name = re.sub(r'\s+店\s*$', '', core_name).strip()
    
    queries = [
        f"{name} {area} 食べログ",
        f"{core_name} {area} site:tabelog.com/tokyo",
    ]
    
    for query in queries:
        google_url = f"https://www.google.com/search?hl=ja&gl=jp&pws=0&num=10&q={query}"
        print(f"  🔍 Google検索: {query[:40]}...")
        
        try:
            page.goto(google_url, wait_until='domcontentloaded', timeout=60000)
            page.wait_for_timeout(2000)
            
            # Google同意画面対応
            try:
                consent = page.locator('#L2AGLb')
                if consent.count():
                    consent.first.click(timeout=3000)
                    page.wait_for_load_state('domcontentloaded', timeout=15000)
                    page.wait_for_timeout(1500)
            except:
                pass
            
            # リンクを取得
            hrefs = page.eval_on_selector_all('a', 'els => els.map(e => e.href)')
            
            for href in hrefs:
                if not href or 'tabelog.com' not in href:
                    continue
                
                # 食べログURLを抽出
                match = re.search(r'(https?://(?:s\.)?tabelog\.com/tokyo/A\d+/A\d+/\d+/?)', href)
                if match:
                    url = match.group(1).rstrip('/') + '/'
                    url = url.replace('s.tabelog.com', 'tabelog.com')
                    return url
        
        except Exception as e:
            print(f"  ⚠️ Google検索エラー: {e}")
    
    return None

def scrape_reviews_from_tabelog(page, tabelog_url, restaurant_name):
    """食べログのレビューページからデート関連レビューを収集"""
    reviews = []
    
    try:
        review_url = tabelog_url.rstrip('/') + '/dtlrvwlst/'
        print(f"  📖 レビューページ: {review_url}")
        
        page.goto(review_url, wait_until='domcontentloaded', timeout=60000)
        page.wait_for_timeout(3000)
        
        # レビュー要素を取得
        review_elements = page.query_selector_all('.rvw-item')
        
        for elem in review_elements:
            try:
                # レビューテキスト
                text_elem = elem.query_selector('.rvw-item__rvw-comment, .rvw-item__comment')
                if not text_elem:
                    continue
                    
                text = text_elem.inner_text().strip()
                text = re.sub(r'by\s+[^\s]+(?:\s*\(\d+\))?[^\s]*', '', text)
                text = re.sub(r'\s+', ' ', text).strip()
                
                if len(text) < 30 or len(text) > 1000:
                    continue
                
                # デート関連チェック
                if not is_date_related(text):
                    continue
                
                # 評価
                rating = 4
                rating_elem = elem.query_selector('.rvw-item__ratings--val, .c-rating-v3__val')
                if rating_elem:
                    rating_text = rating_elem.inner_text().strip()
                    match = re.search(r'([0-9.]+)', rating_text)
                    if match:
                        rating = min(5, max(1, round(float(match.group(1)))))
                
                # 日付
                date_elem = elem.query_selector('.rvw-item__visit-date, .rvw-item__date')
                review_date = None
                if date_elem:
                    date_text = date_elem.inner_text().strip()
                    match = re.search(r'(\d{4})年(\d{1,2})月(\d{1,2})日', date_text)
                    if match:
                        review_date = f"{match.group(1)}-{match.group(2).zfill(2)}-{match.group(3).zfill(2)}"
                
                reviews.append({
                    'text': text,
                    'rating': rating,
                    'date': review_date
                })
                
            except Exception as e:
                continue
        
        print(f"  ✅ デート関連レビュー: {len(reviews)}件")
        
    except Exception as e:
        print(f"  ❌ レビュー取得エラー: {e}")
    
    return reviews

def natural_rewrite(text):
    """レビューの自然なリライト"""
    # 重複表現削除
    text = re.sub(r'ですです+', 'です', text)
    text = re.sub(r'でしたでした+', 'でした', text)
    text = re.sub(r'とてもとても+', 'とても', text)
    text = re.sub(r'本当に本当に+', '本当に', text)
    
    # 表現変換
    text = text.replace('美味しかったです', '素晴らしい味わいでした')
    text = text.replace('美味しいです', '素晴らしい味わいです')
    text = text.replace('良かったです', '素晴らしかったです')
    text = text.replace('よかったです', '素晴らしかったです')
    
    return text.strip()

def main():
    input_file = sys.argv[1] if len(sys.argv) > 1 else 'restaurants.json'
    output_file = sys.argv[2] if len(sys.argv) > 2 else 'review_results.json'
    start_idx = int(sys.argv[3]) if len(sys.argv) > 3 else 0
    
    print(f"📖 店舗リスト読み込み: {input_file}")
    with open(input_file, 'r', encoding='utf-8') as f:
        restaurants = json.load(f)
    print(f"   対象店舗: {len(restaurants)}件")
    print(f"   開始位置: {start_idx}")
    
    # 既存結果読み込み
    results = []
    try:
        with open(output_file, 'r', encoding='utf-8') as f:
            results = json.load(f)
        print(f"   既存結果: {len(results)}件")
    except:
        pass
    
    existing_ids = {r['restaurant_id'] for r in results}
    
    with sync_playwright() as p:
        browser = p.chromium.launch(
            headless=True,
            args=[
                '--no-sandbox',
                '--disable-setuid-sandbox',
                '--disable-blink-features=AutomationControlled',
                '--disable-dev-shm-usage',
            ]
        )
        
        context = browser.new_context(
            user_agent='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
            locale='ja-JP',
            viewport={'width': 1920, 'height': 1080},
        )
        
        context.add_init_script("""
            Object.defineProperty(navigator, 'webdriver', {
                get: () => undefined
            });
        """)
        
        page = context.new_page()
        
        total_reviews = 0
        found_restaurants = 0
        
        print("\n🚀 レビュー収集開始...\n")
        
        for i in range(start_idx, len(restaurants)):
            r = restaurants[i]
            
            if r['id'] in existing_ids:
                continue
            
            print(f"[{i+1}/{len(restaurants)}] {r['name']}")
            
            # 食べログURL検索
            tabelog_url = search_tabelog_via_google(
                page, context,
                r['name'],
                r.get('area', '東京'),
                r.get('address', '')
            )
            
            if not tabelog_url:
                print(f"  ✗ 食べログURL見つからず")
                results.append({
                    'restaurant_id': r['id'],
                    'restaurant_name': r['name'],
                    'tabelog_url': None,
                    'reviews': []
                })
            else:
                found_restaurants += 1
                
                # レビュー収集
                reviews = scrape_reviews_from_tabelog(page, tabelog_url, r['name'])
                
                # リライト
                for review in reviews:
                    review['text_rewritten'] = natural_rewrite(review['text'])
                
                total_reviews += len(reviews)
                
                results.append({
                    'restaurant_id': r['id'],
                    'restaurant_name': r['name'],
                    'tabelog_url': tabelog_url,
                    'reviews': reviews
                })
            
            # レート制限
            time.sleep(3 + random.random() * 2)
            
            # 途中保存
            if (i + 1) % 10 == 0:
                with open(output_file, 'w', encoding='utf-8') as f:
                    json.dump(results, f, ensure_ascii=False, indent=2)
                print(f"\n💾 途中保存: {i+1}/{len(restaurants)}, 発見: {found_restaurants}, レビュー: {total_reviews}\n")
        
        browser.close()
    
    # 最終保存
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(results, f, ensure_ascii=False, indent=2)
    
    print(f"\n✅ 完了!")
    print(f"   処理店舗: {len(restaurants) - start_idx}件")
    print(f"   URL発見: {found_restaurants}件")
    print(f"   総レビュー: {total_reviews}件")
    print(f"   出力: {output_file}")

if __name__ == '__main__':
    main()
