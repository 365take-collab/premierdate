import 'dotenv/config'
import { chromium, Browser, Page } from 'playwright'
import * as cheerio from 'cheerio'
import * as fs from 'fs'

interface Restaurant {
  id: string
  name: string
  area: string
}

interface SeatResult {
  id: string
  name: string
  tabelog_name: string | null
  tabelog_url: string | null
  similarity_score: number
  has_counter: boolean | null
  counter_seats: number | null
  total_seats: number | null
  raw_seat_info: string | null
}

// 文字列の正規化
function normalizeName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[\s\-・（）()【】「」『』\[\]]/g, '')
}

// 類似度計算（簡易版）
function similarity(a: string, b: string): number {
  const na = normalizeName(a)
  const nb = normalizeName(b)
  
  // 完全一致
  if (na === nb) return 1
  
  // 部分一致
  if (na.includes(nb) || nb.includes(na)) {
    return Math.min(na.length, nb.length) / Math.max(na.length, nb.length)
  }
  
  // 文字の一致率
  let matches = 0
  for (const char of na) {
    if (nb.includes(char)) matches++
  }
  return matches / Math.max(na.length, nb.length)
}

async function searchTabelog(page: Page, name: string, area: string): Promise<{url: string | null, matchedName: string | null, score: number}> {
  const searchQuery = `${name} ${area}`
  const searchUrl = `https://tabelog.com/tokyo/rstLst/?sk=${encodeURIComponent(searchQuery)}`
  
  try {
    await page.goto(searchUrl, { waitUntil: 'domcontentloaded', timeout: 60000 })
    await page.waitForTimeout(3000)
    
    const html = await page.content()
    const $ = cheerio.load(html)
    
    let bestMatch: string | null = null
    let bestUrl: string | null = null
    let bestScore = 0
    
    $('.list-rst').each((_, element) => {
      const storeName = $(element).find('.list-rst__rst-name-target').text().trim()
      const storeUrl = $(element).find('.list-rst__rst-name-target').attr('href')
      
      if (storeName && storeUrl) {
        const score = similarity(name, storeName)
        if (score > bestScore) {
          bestScore = score
          bestMatch = storeName
          bestUrl = storeUrl
        }
      }
    })
    
    // 類似度0.3以上で採用
    if (bestScore >= 0.3) {
      return { url: bestUrl, matchedName: bestMatch, score: bestScore }
    }
    
    return { url: null, matchedName: null, score: 0 }
  } catch (e) {
    console.error(`  検索エラー: ${e}`)
    return { url: null, matchedName: null, score: 0 }
  }
}

async function getSeatInfo(page: Page, url: string): Promise<{hasCounter: boolean | null, counterSeats: number | null, totalSeats: number | null, rawInfo: string | null}> {
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 })
    await page.waitForTimeout(2000)
    
    const html = await page.content()
    const $ = cheerio.load(html)
    
    let seatText: string | null = null
    
    // テーブル形式の情報を探す
    $('th').each((_, element) => {
      const thText = $(element).text().trim()
      if (thText.includes('席数')) {
        const td = $(element).next('td')
        if (td.length) {
          seatText = td.text().trim()
          return false // break
        }
      }
    })
    
    // dt/dd形式で探す
    if (!seatText) {
      $('dt').each((_, element) => {
        const dtText = $(element).text().trim()
        if (dtText.includes('席数')) {
          const dd = $(element).next('dd')
          if (dd.length) {
            seatText = dd.text().trim()
            return false
          }
        }
      })
    }
    
    if (!seatText) {
      return { hasCounter: null, counterSeats: null, totalSeats: null, rawInfo: null }
    }
    
    // カウンター席の判定
    let hasCounter: boolean | null = null
    let counterSeats: number | null = null
    let totalSeats: number | null = null
    
    if (seatText.includes('カウンター')) {
      hasCounter = true
      const counterMatch = seatText.match(/カウンター\s*(\d+)\s*席/)
      if (counterMatch) {
        counterSeats = parseInt(counterMatch[1])
      }
    } else if (seatText.includes('テーブル') && !seatText.includes('カウンター')) {
      hasCounter = false
    }
    
    // 総席数
    const totalMatch = seatText.match(/(\d+)\s*席/)
    if (totalMatch) {
      totalSeats = parseInt(totalMatch[1])
    }
    
    return { hasCounter, counterSeats, totalSeats, rawInfo: seatText }
  } catch (e) {
    console.error(`  席情報取得エラー: ${e}`)
    return { hasCounter: null, counterSeats: null, totalSeats: null, rawInfo: null }
  }
}

async function main() {
  const inputFile = process.argv[2] || 'restaurants.json'
  const outputFile = process.argv[3] || 'seat_results.json'
  const startIndex = parseInt(process.argv[4] || '0')
  
  console.log(`📖 店舗リスト読み込み: ${inputFile}`)
  const restaurants: Restaurant[] = JSON.parse(fs.readFileSync(inputFile, 'utf-8'))
  console.log(`   対象店舗: ${restaurants.length}件`)
  console.log(`   開始位置: ${startIndex}`)
  
  // 既存結果の読み込み
  let results: SeatResult[] = []
  try {
    results = JSON.parse(fs.readFileSync(outputFile, 'utf-8'))
    console.log(`   既存結果: ${results.length}件`)
  } catch {}
  
  const existingIds = new Set(results.map(r => r.id))
  
  // ブラウザ起動（headless: false が重要！）
  const browser = await chromium.launch({ headless: false })
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    locale: 'ja-JP',
  })
  const page = await context.newPage()
  
  let matched = 0
  let success = 0
  
  console.log('\n🚀 スクレイピング開始...\n')
  
  for (let i = startIndex; i < restaurants.length; i++) {
    const r = restaurants[i]
    
    if (existingIds.has(r.id)) continue
    
    console.log(`[${i + 1}/${restaurants.length}] ${r.name}`)
    
    // 検索
    const { url, matchedName, score } = await searchTabelog(page, r.name, r.area || '東京')
    
    const result: SeatResult = {
      id: r.id,
      name: r.name,
      tabelog_name: matchedName,
      tabelog_url: url,
      similarity_score: score,
      has_counter: null,
      counter_seats: null,
      total_seats: null,
      raw_seat_info: null,
    }
    
    if (url) {
      matched++
      console.log(`  → マッチ: ${matchedName} (類似度: ${score.toFixed(2)})`)
      
      // 席情報取得
      const seatInfo = await getSeatInfo(page, url)
      result.has_counter = seatInfo.hasCounter
      result.counter_seats = seatInfo.counterSeats
      result.total_seats = seatInfo.totalSeats
      result.raw_seat_info = seatInfo.rawInfo
      
      if (seatInfo.hasCounter !== null) {
        success++
        console.log(`  ✓ カウンター: ${seatInfo.hasCounter}, 席情報: ${seatInfo.rawInfo}`)
      } else if (seatInfo.rawInfo) {
        console.log(`  - 席情報あり: ${seatInfo.rawInfo}`)
      } else {
        console.log(`  - 席情報なし`)
      }
    } else {
      console.log(`  ✗ マッチする店舗なし`)
    }
    
    results.push(result)
    
    // レート制限対策
    await page.waitForTimeout(2000 + Math.random() * 2000)
    
    // 途中保存
    if ((i + 1) % 20 === 0) {
      fs.writeFileSync(outputFile, JSON.stringify(results, null, 2))
      console.log(`\n💾 途中保存: ${i + 1}/${restaurants.length}, マッチ: ${matched}, 席情報: ${success}\n`)
    }
  }
  
  await browser.close()
  
  // 最終保存
  fs.writeFileSync(outputFile, JSON.stringify(results, null, 2))
  
  console.log(`\n✅ 完了!`)
  console.log(`   マッチ: ${matched}/${restaurants.length - startIndex}件`)
  console.log(`   席情報取得: ${success}件`)
  console.log(`   出力: ${outputFile}`)
}

main().catch(console.error)
