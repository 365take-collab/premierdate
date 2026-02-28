#!/usr/bin/env python3
"""
RunPod用 新店舗データ収集スクリプト
東京カレンダー、食べログの新着店舗を収集
"""

import json
import time
import random
import re
import sys
from playwright.sync_api import sync_playwright

# 収集対象エリア
TARGET_AREAS = [
    '渋谷', '新宿', '銀座', '恵比寿', '六本木', '表参道',
    '代官山', '中目黒', '青山', '赤坂', '麻布十番',
    '池袋', '品川', '目黒', '自由が丘', '二子玉川',
]

# 東京カレンダーのカテゴリURL
TOKYO_CALENDAR_CATEGORIES = [
    'https://tokyo-calendar.jp/restaurant?area=shibuya',
    'https://tokyo-calendar.jp/restaurant?area=shinjuku',
    'https://tokyo-calendar.jp/restaurant?area=ginza',
    'https://tokyo-calendar.jp/restaurant?area=ebisu',
    'https://tokyo-calendar.jp/restaurant?area=roppongi',
]

def extract_area_from_url(url):
    """URLからエリア名を抽出"""
    area_mapping = {
        'shibuya': '渋谷',
        'shinjuku': '新宿',
        'ginza': '銀座',
        'ebisu': '恵比寿',
        'roppongi': '六本木',
        'omotesando': '表参道',
        'daikanyama': '代官山',
        'nakameguro': '中目黒',
        'aoyama': '青山',
    }
    
    for key, value in area_mapping.items():
        if key in url.lower():
            return value
    
    return '東京'

def scrape_tokyo_calendar(page, url):
    """東京カレンダーから店舗情報を取得"""
    restaurants = []
    
    try:
        print(f"  🔍 アクセス: {url}")
        page.goto(url, wait_until='domcontentloaded', timeout=60000)
        page.wait_for_timeout(3000)
        
        # スクロールして全店舗を読み込む
        for _ in range(3):
            page.evaluate('window.scrollTo(0, document.body.scrollHeight)')
            page.wait_for_timeout(1000)
        
        # 店舗カードを取得
        cards = page.query_selector_all('.restaurant-card, .shop-card, [class*="restaurant"]')
        
        area = extract_area_from_url(url)
        
        for card in cards:
            try:
                # 店名
                name_elem = card.query_selector('h2, h3, .name, [class*="name"]')
                if not name_elem:
                    continue
                name = name_elem.inner_text().strip()
                
                if not name or len(name) < 2:
                    continue
                
                # 住所/駅
                address_elem = card.query_selector('.address, .station, [class*="address"]')
                address = address_elem.inner_text().strip() if address_elem else f'{area}駅周辺'
                
                # URL
                link_elem = card.query_selector('a')
                restaurant_url = link_elem.get_attribute('href') if link_elem else None
                if restaurant_url and not restaurant_url.startswith('http'):
                    restaurant_url = f"https://tokyo-calendar.jp{restaurant_url}"
                
                # 説明
                desc_elem = card.query_selector('.description, .comment, p')
                description = desc_elem.inner_text().strip() if desc_elem else ''
                
                restaurants.append({
                    'name': name,
                    'address': address,
                    'area': area,
                    'description': description[:200] if description else '',
                    'source': 'tokyo-calendar',
                    'source_url': restaurant_url,
                    'latitude': None,
                    'longitude': None,
                })
                
            except Exception:
                continue
        
        print(f"  ✅ 取得: {len(restaurants)}件")
        
    except Exception as e:
        print(f"  ❌ エラー: {e}")
    
    return restaurants

def scrape_tabelog_ranking(page, area):
    """食べログのランキングから店舗を取得"""
    restaurants = []
    
    # 食べログのランキングURL（デート向け）
    url = f"https://tabelog.com/tokyo/rstLst/?sk=%E3%83%87%E3%83%BC%E3%83%88&Cat=RC&LstCat=RC01&RdoCosTp=2&svd=20250110&svps=2&svt=1900&SrtT=rt&Srt=D"
    
    try:
        print(f"  🔍 食べログランキング: {area}")
        page.goto(url, wait_until='domcontentloaded', timeout=60000)
        page.wait_for_timeout(3000)
        
        # 店舗リストを取得
        items = page.query_selector_all('.list-rst, .js-rst-cassette-wrap')
        
        for item in items[:20]:  # 上位20件
            try:
                # 店名
                name_elem = item.query_selector('.list-rst__rst-name-target, .rlist-rst-name')
                if not name_elem:
                    continue
                name = name_elem.inner_text().strip()
                
                # 住所
                address_elem = item.query_selector('.list-rst__area-genre, .rlist-area')
                address = address_elem.inner_text().strip() if address_elem else f'{area}駅周辺'
                
                # URL
                link_elem = item.query_selector('a.list-rst__rst-name-target, a')
                restaurant_url = link_elem.get_attribute('href') if link_elem else None
                
                restaurants.append({
                    'name': name,
                    'address': address,
                    'area': area,
                    'source': 'tabelog',
                    'source_url': restaurant_url,
                    'latitude': None,
                    'longitude': None,
                })
                
            except Exception:
                continue
        
        print(f"  ✅ 取得: {len(restaurants)}件")
        
    except Exception as e:
        print(f"  ❌ エラー: {e}")
    
    return restaurants

def main():
    output_file = sys.argv[1] if len(sys.argv) > 1 else 'new_restaurants.json'
    
    print("🚀 新店舗データ収集開始")
    
    # 既存の店舗ID読み込み
    existing_names = set()
    try:
        with open('restaurants.json', 'r', encoding='utf-8') as f:
            existing = json.load(f)
            existing_names = {r['name'] for r in existing}
        print(f"   既存店舗: {len(existing_names)}件")
    except:
        pass
    
    # 結果読み込み
    all_restaurants = []
    try:
        with open(output_file, 'r', encoding='utf-8') as f:
            all_restaurants = json.load(f)
        print(f"   既存結果: {len(all_restaurants)}件")
    except:
        pass
    
    collected_names = {r['name'] for r in all_restaurants}
    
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
        
        print("\n📗 東京カレンダーから収集")
        print("=" * 50)
        
        for i, url in enumerate(TOKYO_CALENDAR_CATEGORIES):
            print(f"\n[{i+1}/{len(TOKYO_CALENDAR_CATEGORIES)}]")
            
            restaurants = scrape_tokyo_calendar(page, url)
            
            # 新規のみ追加
            new_count = 0
            for r in restaurants:
                if r['name'] not in existing_names and r['name'] not in collected_names:
                    all_restaurants.append(r)
                    collected_names.add(r['name'])
                    new_count += 1
            
            print(f"  新規追加: {new_count}件")
            
            time.sleep(2 + random.random() * 2)
        
        print("\n📙 食べログランキングから収集")
        print("=" * 50)
        
        for i, area in enumerate(TARGET_AREAS[:5]):  # 主要5エリア
            print(f"\n[{i+1}/5] {area}")
            
            restaurants = scrape_tabelog_ranking(page, area)
            
            new_count = 0
            for r in restaurants:
                if r['name'] not in existing_names and r['name'] not in collected_names:
                    all_restaurants.append(r)
                    collected_names.add(r['name'])
                    new_count += 1
            
            print(f"  新規追加: {new_count}件")
            
            time.sleep(3 + random.random() * 2)
        
        browser.close()
    
    # 保存
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(all_restaurants, f, ensure_ascii=False, indent=2)
    
    # サマリー
    print("\n" + "=" * 50)
    print("📊 収集サマリー")
    print("=" * 50)
    
    source_counts = {}
    for r in all_restaurants:
        source = r.get('source', '不明')
        source_counts[source] = source_counts.get(source, 0) + 1
    
    for source, count in sorted(source_counts.items(), key=lambda x: -x[1]):
        print(f"  {source}: {count}件")
    
    print(f"\n✅ 完了! 新規店舗: {len(all_restaurants)}件")
    print(f"   出力: {output_file}")

if __name__ == '__main__':
    main()
