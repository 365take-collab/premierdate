#!/usr/bin/env python3
"""
RunPod用 ラブホテル情報収集スクリプト
ハッピーホテルから最新のラブホテル情報を取得
"""

import json
import time
import random
import re
import sys
from playwright.sync_api import sync_playwright

# 対象エリアと駅ID
STATION_MAPPING = {
    '渋谷': '1311302000100001',
    '新宿': '1310404600300000',
    '東新宿': '1310407900100010',
    '上野': '1310600700700001',
    '池袋': '1311601700100028',
    '六本木': '1310302900600001',
    '恵比寿': '1311300600100005',
    '横浜': '1410301600200000',
    '銀座': '1310102600200000',
    '赤坂': '1310302500100001',
    '品川': '1311301200200000',
    '五反田': '1311300200100000',
    '大塚': '1311101000100004',
    '新橋': '1310302100100006',
}

def estimate_area_from_address(address, station=None):
    """住所からエリア名を推定"""
    if station:
        if '東新宿' in station: return '新大久保'
        if '新宿' in station: return '新宿'
        if '上野' in station: return '上野'
        if '池袋' in station: return '池袋'
        if '渋谷' in station: return '渋谷'
        if '六本木' in station or '恵比寿' in station: return '港区'
        if '横浜' in station: return '横浜'
        if '銀座' in station: return '銀座'
    
    area_keywords = {
        '渋谷': '渋谷',
        '新宿': '新宿',
        '歌舞伎町': '新宿',
        '新大久保': '新大久保',
        '上野': '上野',
        '池袋': '池袋',
        '六本木': '六本木',
        '恵比寿': '恵比寿',
        '銀座': '銀座',
        '横浜': '横浜',
    }
    
    for keyword, area in area_keywords.items():
        if keyword in address:
            return area
    
    return '東京'

def scrape_hotels_from_station(page, station_name, station_id):
    """ハッピーホテルから駅周辺のラブホテルを取得"""
    hotels = []
    
    url = f"https://happyhotel.jp/search/kodawari/list?station_id={station_id}"
    print(f"  🔍 検索URL: {url}")
    
    try:
        page.goto(url, wait_until='domcontentloaded', timeout=60000)
        page.wait_for_timeout(3000)
        
        # ホテルカードを取得
        hotel_cards = page.query_selector_all('.hotel-card, .search-result-item, .hotel-list-item')
        
        if not hotel_cards:
            # 別のセレクタを試す
            hotel_cards = page.query_selector_all('[class*="hotel"]')
        
        print(f"  📊 検出したホテルカード: {len(hotel_cards)}件")
        
        for card in hotel_cards:
            try:
                # 名前
                name_elem = card.query_selector('h2, h3, .hotel-name, [class*="name"]')
                if not name_elem:
                    continue
                name = name_elem.inner_text().strip()
                
                if not name or len(name) < 2:
                    continue
                
                # 住所
                address_elem = card.query_selector('.address, [class*="address"], p')
                address = address_elem.inner_text().strip() if address_elem else ''
                
                # URL
                link_elem = card.query_selector('a')
                hotel_url = link_elem.get_attribute('href') if link_elem else None
                if hotel_url and not hotel_url.startswith('http'):
                    hotel_url = f"https://happyhotel.jp{hotel_url}"
                
                # エリア推定
                area = estimate_area_from_address(address, station_name)
                
                hotels.append({
                    'name': name,
                    'address': address,
                    'area': area,
                    'station': station_name,
                    'url': hotel_url,
                    'latitude': None,
                    'longitude': None,
                })
                
            except Exception as e:
                continue
        
    except Exception as e:
        print(f"  ❌ スクレイピングエラー: {e}")
    
    return hotels

def main():
    output_file = sys.argv[1] if len(sys.argv) > 1 else 'love_hotels.json'
    
    print("🚀 ラブホテル情報収集開始")
    print(f"   対象エリア: {len(STATION_MAPPING)}箇所")
    print(f"   出力ファイル: {output_file}")
    
    # 既存結果読み込み
    all_hotels = []
    existing_names = set()
    try:
        with open(output_file, 'r', encoding='utf-8') as f:
            all_hotels = json.load(f)
            existing_names = {h['name'] for h in all_hotels}
        print(f"   既存結果: {len(all_hotels)}件")
    except:
        pass
    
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
        
        print("\n")
        
        for i, (station_name, station_id) in enumerate(STATION_MAPPING.items()):
            print(f"[{i+1}/{len(STATION_MAPPING)}] {station_name}駅周辺")
            
            hotels = scrape_hotels_from_station(page, station_name, station_id)
            
            # 新規のみ追加
            new_count = 0
            for hotel in hotels:
                if hotel['name'] not in existing_names:
                    all_hotels.append(hotel)
                    existing_names.add(hotel['name'])
                    new_count += 1
            
            print(f"  ✅ 取得: {len(hotels)}件, 新規: {new_count}件")
            
            # レート制限
            time.sleep(2 + random.random() * 2)
            
            # 途中保存
            with open(output_file, 'w', encoding='utf-8') as f:
                json.dump(all_hotels, f, ensure_ascii=False, indent=2)
        
        browser.close()
    
    # エリア別サマリー
    print("\n" + "=" * 50)
    print("📊 エリア別サマリー")
    print("=" * 50)
    
    area_counts = {}
    for hotel in all_hotels:
        area = hotel.get('area', '不明')
        area_counts[area] = area_counts.get(area, 0) + 1
    
    for area, count in sorted(area_counts.items(), key=lambda x: -x[1]):
        print(f"  {area}: {count}件")
    
    print(f"\n✅ 完了! 総計: {len(all_hotels)}件")
    print(f"   出力: {output_file}")

if __name__ == '__main__':
    main()
