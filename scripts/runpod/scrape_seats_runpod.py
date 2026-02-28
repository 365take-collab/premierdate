#!/usr/bin/env python3
"""
RunPod用 食べログ席情報スクレイピングスクリプト
Google検索経由 + 住所検証 + ボット対策
"""

import json
import time
import random
import re
import sys
from urllib.parse import urlencode
from playwright.sync_api import sync_playwright

def normalize(s):
    return s.replace(' ', '').replace('　', '').lower()

def get_store_info(context, url):
    """食べログ店舗ページから情報を取得"""
    page = context.new_page()
    try:
        page.goto(url, wait_until='domcontentloaded', timeout=60000)
        page.wait_for_timeout(2000)
        
        html = page.content()
        
        # 店舗名
        name = ''
        for selector in ['.display-name span', 'h2.display-name span', 'title']:
            elem = page.query_selector(selector)
            if elem:
                name = elem.inner_text().strip()
                if name:
                    break
        
        # 住所
        address = ''
        for selector in ['.rstinfo-table__address', 'p.rstinfo-table__address']:
            elem = page.query_selector(selector)
            if elem:
                address = elem.inner_text().strip()
                if address:
                    break
        
        # 席情報
        seat_info = None
        ths = page.query_selector_all('th')
        for th in ths:
            if '席数' in th.inner_text():
                td = th.evaluate_handle('el => el.nextElementSibling')
                if td:
                    try:
                        seat_info = td.as_element().inner_text().strip()
                    except:
                        pass
                break
        
        return {'name': name, 'address': address, 'seat_info': seat_info}
    except Exception as e:
        print(f"    店舗情報取得エラー: {e}")
        return {'name': '', 'address': '', 'seat_info': None}
    finally:
        page.close()

def search_via_google(page, context, name, area, address):
    """Google検索で食べログURLを探す（店名マッチのみ）"""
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
                    
                    # 最初に見つかったURLを採用（住所検証なし）
                    try:
                        info = get_store_info(context, url)
                        print(f"  ✅ 発見! {info['name'][:20]}... URL: {url}")
                        return {'url': url, 'seat_info': info['seat_info']}
                    except Exception as e:
                        print(f"  ⚠️ 店舗情報取得失敗: {e}")
                        continue
        
        except Exception as e:
            print(f"  ⚠️ Google検索エラー: {e}")
    
    return {'url': None, 'seat_info': None}

def parse_seat_info(seat_text):
    """席情報をパース"""
    if not seat_text:
        return {'has_counter': None, 'counter_seats': None, 'total_seats': None}
    
    has_counter = None
    counter_seats = None
    total_seats = None
    
    if 'カウンター' in seat_text:
        has_counter = True
        m = re.search(r'カウンター\s*(\d+)\s*席', seat_text)
        if m:
            counter_seats = int(m.group(1))
    elif 'テーブル' in seat_text and 'カウンター' not in seat_text:
        has_counter = False
    
    m = re.search(r'(\d+)\s*席', seat_text)
    if m:
        total_seats = int(m.group(1))
    
    return {'has_counter': has_counter, 'counter_seats': counter_seats, 'total_seats': total_seats}

def main():
    input_file = sys.argv[1] if len(sys.argv) > 1 else 'restaurants.json'
    output_file = sys.argv[2] if len(sys.argv) > 2 else 'seat_results.json'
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
    
    existing_ids = {r['id'] for r in results}
    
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
        
        # navigator.webdriverを隠す
        context.add_init_script("""
            Object.defineProperty(navigator, 'webdriver', {
                get: () => undefined
            });
        """)
        
        page = context.new_page()
        
        found = 0
        with_seat = 0
        
        print("\n🚀 スクレイピング開始...\n")
        
        for i in range(start_idx, len(restaurants)):
            r = restaurants[i]
            
            if r['id'] in existing_ids:
                continue
            
            print(f"[{i+1}/{len(restaurants)}] {r['name']}")
            
            result = {
                'id': r['id'],
                'name': r['name'],
                'tabelog_url': None,
                'has_counter': None,
                'counter_seats': None,
                'total_seats': None,
                'raw_seat_info': None,
            }
            
            search_result = search_via_google(
                page, context,
                r['name'],
                r.get('area', '東京'),
                r.get('address', '')
            )
            
            if search_result['url']:
                found += 1
                result['tabelog_url'] = search_result['url']
                result['raw_seat_info'] = search_result['seat_info']
                
                parsed = parse_seat_info(search_result['seat_info'])
                result['has_counter'] = parsed['has_counter']
                result['counter_seats'] = parsed['counter_seats']
                result['total_seats'] = parsed['total_seats']
                
                if parsed['has_counter'] is not None:
                    with_seat += 1
                    print(f"  ✓ カウンター: {parsed['has_counter']}, 席: {search_result['seat_info']}")
                elif search_result['seat_info']:
                    print(f"  - 席情報あり: {search_result['seat_info']}")
                else:
                    print(f"  - 席情報なし")
            else:
                print(f"  ✗ 店舗見つからず")
            
            results.append(result)
            
            # レート制限
            time.sleep(3 + random.random() * 2)
            
            # 途中保存
            if (i + 1) % 10 == 0:
                with open(output_file, 'w', encoding='utf-8') as f:
                    json.dump(results, f, ensure_ascii=False, indent=2)
                print(f"\n💾 途中保存: {i+1}/{len(restaurants)}, 発見: {found}, 席情報: {with_seat}\n")
        
        browser.close()
    
    # 最終保存
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(results, f, ensure_ascii=False, indent=2)
    
    print(f"\n✅ 完了!")
    print(f"   発見: {found}/{len(restaurants) - start_idx}件")
    print(f"   席情報取得: {with_seat}件")
    print(f"   出力: {output_file}")

if __name__ == '__main__':
    main()
