#!/usr/bin/env python3
"""
Playwrightを使って食べログから横並び席情報をスクレイピング
"""

from playwright.sync_api import sync_playwright
import json
import time
import random
import re
import sys
from difflib import SequenceMatcher

def normalize_name(name: str) -> str:
    """店舗名を正規化"""
    name = name.lower()
    name = re.sub(r'[\s\-・（）()【】「」『』\[\]]+', '', name)
    return name

def similarity(a: str, b: str) -> float:
    """類似度計算"""
    return SequenceMatcher(None, normalize_name(a), normalize_name(b)).ratio()

def search_and_get_seat_info(page, restaurant_name: str, area: str = None) -> dict:
    """食べログで店舗を検索し、席情報を取得"""
    result = {
        'tabelog_name': None,
        'tabelog_url': None,
        'similarity_score': 0,
        'has_counter': None,
        'counter_seats': None,
        'total_seats': None,
        'raw_seat_info': None,
    }
    
    try:
        # 検索
        query = f"{restaurant_name} {area}" if area else restaurant_name
        search_url = f"https://tabelog.com/rstLst/?vs=1&sk={query}"
        
        page.goto(search_url, wait_until='networkidle', timeout=30000)
        time.sleep(2)  # JavaScript読み込み待ち
        
        # 検索結果を取得
        links = page.query_selector_all('a.list-rst__rst-name-target')
        
        best_match = None
        best_url = None
        best_score = 0
        
        for link in links[:10]:  # 最初の10件だけチェック
            text = link.inner_text().strip()
            href = link.get_attribute('href')
            
            score = similarity(restaurant_name, text)
            if score > best_score:
                best_score = score
                best_match = text
                best_url = href
        
        # 類似度が0.3以上の場合のみ詳細ページへ
        if best_score >= 0.3 and best_url:
            result['tabelog_name'] = best_match
            result['tabelog_url'] = best_url
            result['similarity_score'] = best_score
            
            # 詳細ページへ
            page.goto(best_url, wait_until='networkidle', timeout=30000)
            time.sleep(1)
            
            # 席情報を探す
            seat_text = None
            
            # 方法1: テーブルのth/tdから
            ths = page.query_selector_all('th')
            for th in ths:
                if '席数' in th.inner_text():
                    td = th.evaluate_handle('el => el.nextElementSibling').as_element()
                    if td:
                        seat_text = td.inner_text().strip()
                        break
            
            # 方法2: dtとddから
            if not seat_text:
                dts = page.query_selector_all('dt')
                for dt in dts:
                    if '席数' in dt.inner_text():
                        dd = dt.evaluate_handle('el => el.nextElementSibling').as_element()
                        if dd:
                            seat_text = dd.inner_text().strip()
                            break
            
            if seat_text:
                result['raw_seat_info'] = seat_text
                
                if 'カウンター' in seat_text:
                    result['has_counter'] = True
                    counter_match = re.search(r'カウンター\s*(\d+)\s*席', seat_text)
                    if counter_match:
                        result['counter_seats'] = int(counter_match.group(1))
                elif 'テーブル' in seat_text and 'カウンター' not in seat_text:
                    result['has_counter'] = False
                
                total_match = re.search(r'(\d+)\s*席', seat_text)
                if total_match:
                    result['total_seats'] = int(total_match.group(1))
    
    except Exception as e:
        print(f"  エラー: {e}")
    
    return result


def main():
    input_file = sys.argv[1] if len(sys.argv) > 1 else 'restaurants.json'
    output_file = sys.argv[2] if len(sys.argv) > 2 else 'seat_results.json'
    start_index = int(sys.argv[3]) if len(sys.argv) > 3 else 0
    
    print(f"📖 店舗リスト読み込み: {input_file}")
    with open(input_file, 'r', encoding='utf-8') as f:
        restaurants = json.load(f)
    print(f"   対象店舗: {len(restaurants)}件")
    print(f"   開始位置: {start_index}")
    
    # 既存の結果があれば読み込む
    try:
        with open(output_file, 'r', encoding='utf-8') as f:
            results = json.load(f)
        print(f"   既存結果: {len(results)}件")
    except:
        results = []
    
    existing_ids = {r['id'] for r in results}
    
    success = 0
    matched = 0
    
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(
            user_agent='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'
        )
        page = context.new_page()
        
        print("\n🚀 スクレイピング開始...\n")
        
        for i, r in enumerate(restaurants[start_index:], start=start_index):
            if r['id'] in existing_ids:
                continue
            
            print(f"[{i+1}/{len(restaurants)}] {r['name']}")
            
            info = search_and_get_seat_info(page, r['name'], r.get('area'))
            
            if info['tabelog_url']:
                matched += 1
                print(f"  → マッチ: {info['tabelog_name']} (類似度: {info['similarity_score']:.2f})")
                
                if info['has_counter'] is not None:
                    success += 1
                    print(f"  ✓ カウンター: {info['has_counter']}, 席情報: {info['raw_seat_info']}")
                elif info['raw_seat_info']:
                    print(f"  - 席情報あり: {info['raw_seat_info']}")
                else:
                    print(f"  - 席情報なし")
            else:
                print(f"  ✗ マッチする店舗なし")
            
            results.append({
                'id': r['id'],
                'name': r['name'],
                **info,
            })
            
            # レート制限対策
            time.sleep(random.uniform(2, 4))
            
            # 途中保存
            if (i + 1) % 20 == 0:
                with open(output_file, 'w', encoding='utf-8') as f:
                    json.dump(results, f, ensure_ascii=False, indent=2)
                print(f"\n💾 途中保存: {i+1}/{len(restaurants)}, マッチ: {matched}, 席情報: {success}\n")
        
        browser.close()
    
    # 最終保存
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(results, f, ensure_ascii=False, indent=2)
    
    print(f"\n✅ 完了!")
    print(f"   マッチ: {matched}/{len(restaurants)}件")
    print(f"   席情報取得: {success}件")
    print(f"   出力: {output_file}")


if __name__ == '__main__':
    main()
