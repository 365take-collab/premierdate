#!/usr/bin/env python3
"""
食べログから横並び席情報をスクレイピングするスクリプト
店舗名の類似度マッチング機能付き
"""

import requests
from bs4 import BeautifulSoup
import json
import time
import random
import re
from urllib.parse import quote
import sys
from difflib import SequenceMatcher

# ユーザーエージェント
HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
    'Accept-Language': 'ja,en-US;q=0.7,en;q=0.3',
}

def normalize_name(name: str) -> str:
    """店舗名を正規化（比較用）"""
    # カタカナ→ひらがな変換は複雑なので、スペースと記号を除去するだけ
    name = name.lower()
    name = re.sub(r'[\s\-・（）()【】「」『』\[\]]+', '', name)
    return name

def similarity(a: str, b: str) -> float:
    """2つの文字列の類似度を計算 (0-1)"""
    return SequenceMatcher(None, normalize_name(a), normalize_name(b)).ratio()

def search_tabelog(restaurant_name: str, area: str = None) -> tuple[str | None, str | None, float]:
    """食べログで店舗を検索し、最も類似度の高い店舗を返す"""
    query = f"{restaurant_name} {area}" if area else restaurant_name
    search_url = f"https://tabelog.com/rstLst/?vs=1&sk={quote(query)}"
    
    try:
        response = requests.get(search_url, headers=HEADERS, timeout=10)
        if response.status_code != 200:
            return None, None, 0
        
        soup = BeautifulSoup(response.text, 'html.parser')
        
        # 検索結果から全ての店舗を取得
        links = soup.select('a.list-rst__rst-name-target')
        
        best_match = None
        best_url = None
        best_score = 0
        
        for link in links:
            href = link.get('href', '')
            text = link.get_text(strip=True)
            
            score = similarity(restaurant_name, text)
            if score > best_score:
                best_score = score
                best_match = text
                best_url = href
        
        # 類似度が0.4以上の場合のみ採用
        if best_score >= 0.4:
            return best_url, best_match, best_score
        
        return None, None, 0
    except Exception as e:
        print(f"  検索エラー: {e}")
        return None, None, 0


def get_seat_info(detail_url: str) -> dict:
    """店舗詳細ページから席情報を取得"""
    result = {
        'has_counter': None,
        'counter_seats': None,
        'total_seats': None,
        'raw_seat_info': None,
    }
    
    try:
        response = requests.get(detail_url, headers=HEADERS, timeout=10)
        if response.status_code != 200:
            return result
        
        soup = BeautifulSoup(response.text, 'html.parser')
        
        # 席数情報を探す（複数のセレクタを試す）
        seat_text = None
        
        # 方法1: テーブルから探す
        for th in soup.select('th'):
            if '席数' in th.get_text():
                td = th.find_next_sibling('td')
                if td:
                    seat_text = td.get_text(strip=True)
                    break
        
        # 方法2: 詳細ページのdlリストから探す
        if not seat_text:
            for dt in soup.select('dt'):
                if '席数' in dt.get_text():
                    dd = dt.find_next_sibling('dd')
                    if dd:
                        seat_text = dd.get_text(strip=True)
                        break
        
        if seat_text:
            result['raw_seat_info'] = seat_text
            
            # カウンター席があるか判定
            if 'カウンター' in seat_text:
                result['has_counter'] = True
                
                # カウンター席数を抽出 (例: "カウンター8席")
                counter_match = re.search(r'カウンター\s*(\d+)\s*席', seat_text)
                if counter_match:
                    result['counter_seats'] = int(counter_match.group(1))
            elif 'テーブル' in seat_text and 'カウンター' not in seat_text:
                result['has_counter'] = False
            
            # 総席数を抽出
            total_match = re.search(r'(\d+)\s*席', seat_text)
            if total_match:
                result['total_seats'] = int(total_match.group(1))
        
        return result
    except Exception as e:
        print(f"  詳細取得エラー: {e}")
        return result


def load_restaurants(input_file: str) -> list:
    """店舗リストをJSONから読み込む"""
    with open(input_file, 'r', encoding='utf-8') as f:
        return json.load(f)


def save_results(results: list, output_file: str):
    """結果をJSONに保存"""
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(results, f, ensure_ascii=False, indent=2)


def main():
    input_file = sys.argv[1] if len(sys.argv) > 1 else 'restaurants.json'
    output_file = sys.argv[2] if len(sys.argv) > 2 else 'seat_results.json'
    start_index = int(sys.argv[3]) if len(sys.argv) > 3 else 0
    
    print(f"📖 店舗リスト読み込み: {input_file}")
    restaurants = load_restaurants(input_file)
    print(f"   対象店舗: {len(restaurants)}件")
    print(f"   開始位置: {start_index}")
    print()
    
    # 既存の結果があれば読み込む
    try:
        with open(output_file, 'r', encoding='utf-8') as f:
            results = json.load(f)
        print(f"   既存結果: {len(results)}件")
    except:
        results = []
    
    # 既にIDがある分はスキップ
    existing_ids = {r['id'] for r in results}
    
    success = 0
    matched = 0
    
    for i, r in enumerate(restaurants[start_index:], start=start_index):
        # 既に処理済みならスキップ
        if r['id'] in existing_ids:
            continue
            
        print(f"[{i+1}/{len(restaurants)}] {r['name']}")
        
        # 食べログで検索（類似度マッチング）
        detail_url, matched_name, score = search_tabelog(r['name'], r.get('area'))
        
        if detail_url:
            matched += 1
            print(f"  → マッチ: {matched_name} (類似度: {score:.2f})")
            
            # 席情報を取得
            time.sleep(1)  # レート制限対策
            seat_info = get_seat_info(detail_url)
            
            if seat_info['has_counter'] is not None:
                success += 1
                print(f"  ✓ カウンター: {seat_info['has_counter']}, 席情報: {seat_info['raw_seat_info']}")
            elif seat_info['raw_seat_info']:
                print(f"  - 席情報あり（判定不能）: {seat_info['raw_seat_info']}")
            else:
                print(f"  - 席情報なし")
            
            results.append({
                'id': r['id'],
                'name': r['name'],
                'tabelog_name': matched_name,
                'tabelog_url': detail_url,
                'similarity_score': score,
                **seat_info,
            })
        else:
            print(f"  ✗ マッチする店舗なし")
            results.append({
                'id': r['id'],
                'name': r['name'],
                'tabelog_url': None,
                'has_counter': None,
            })
        
        # レート制限対策（1-2秒のランダム待機）
        time.sleep(random.uniform(1, 2))
        
        # 途中保存（50件ごと）
        if (i + 1) % 50 == 0:
            save_results(results, output_file)
            print(f"\n💾 途中保存: {output_file}")
            print(f"   進捗: {i+1}/{len(restaurants)}, マッチ: {matched}, 席情報取得: {success}\n")
    
    # 最終保存
    save_results(results, output_file)
    print(f"\n✅ 完了!")
    print(f"   マッチ: {matched}/{len(restaurants)}件")
    print(f"   席情報取得: {success}件")
    print(f"   出力: {output_file}")


if __name__ == '__main__':
    main()
