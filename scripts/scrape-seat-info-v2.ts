import 'dotenv/config'
import { chromium, BrowserContext, Page } from 'playwright'
import * as cheerio from 'cheerio'
import * as fs from 'fs'

interface Restaurant {
  id: string
  name: string
  area: string
  address: string
}

interface SeatResult {
  id: string
  name: string
  tabelog_url: string | null
  has_counter: boolean | null
  counter_seats: number | null
  total_seats: number | null
  raw_seat_info: string | null
}

// 住所から区/市を抽出
function extractWardCity(addr: string): string | null {
  const a = addr.replace(/\s+/g, '')
  const m = a.match(/[^0-9]{1,10}(区|市|町|村)/)
  return m?.[0] ?? null
}

// 住所の一致度を計算
function calcAddressMatchScore(dbAddress: string, tabelogAddress: string, area: string): number {
  const normalize = (s: string) => s.replace(/\s+/g, '').toLowerCase()
  const db = normalize(dbAddress)
  const tb = normalize(tabelogAddress)
  const areaN = normalize(area)

  let score = 0

  const wardCity = extractWardCity(dbAddress)
  if (wardCity && tb.includes(normalize(wardCity))) {
    score += 70
  }

  if (areaN && tb.includes(areaN)) {
    score += 20
  }

  const prefMatch = db.match(/(東京都|神奈川県|埼玉県|千葉県|大阪府|京都府|北海道|福岡県)/)
  if (prefMatch && tb.includes(normalize(prefMatch[1]))) {
    score += 10
  }

  return score
}

// 食べログ店舗ページから店舗情報を取得
async function fetchTabelogStoreInfo(context: BrowserContext, storeUrl: string): Promise<{ name: string; address: string; seatInfo: string | null }> {
  const page = await context.newPage()
  try {
    await page.goto(storeUrl, { waitUntil: 'domcontentloaded', timeout: 60000 })
    await page.waitForTimeout(2000)
    const html = await page.content()
    const $ = cheerio.load(html)

    const name =
      $('.display-name span').first().text().trim() ||
      $('h2.display-name span').first().text().trim() ||
      $('title').text().trim()

    const addr =
      $('.rstinfo-table__address').first().text().replace(/\s+/g, ' ').trim() ||
      $('p.rstinfo-table__address').first().text().replace(/\s+/g, ' ').trim()

    // 席情報を探す
    let seatInfo: string | null = null
    $('th').each((_, element) => {
      const thText = $(element).text().trim()
      if (thText.includes('席数')) {
        const td = $(element).next('td')
        if (td.length) {
          seatInfo = td.text().replace(/\s+/g, ' ').trim()
          return false
        }
      }
    })

    return { name, address: addr, seatInfo }
  } finally {
    await page.close().catch(() => {})
  }
}

// Google検索で食べログURLを探す
async function searchTabelogViaGoogle(page: Page, restaurantName: string, area: string, address: string, context: BrowserContext): Promise<{ url: string | null; seatInfo: string | null }> {
  const coreRestaurantName = restaurantName
    .replace(/\s*(本店|銀座店|渋谷店|新宿店|上野店|池袋店|六本木店|赤坂店|恵比寿店|表参道店|青山店|麻布店|丸の内店|有楽町店)\s*$/g, '')
    .replace(/\s+店\s*$/g, '')
    .trim()

  const googleQueries = [
    `${restaurantName} ${area} 食べログ`,
    `${coreRestaurantName} ${area} site:tabelog.com/tokyo`,
  ]

  for (const query of googleQueries) {
    const googleSearchUrl = `https://www.google.com/search?hl=ja&gl=jp&pws=0&num=10&q=${encodeURIComponent(query)}`
    
    console.log(`  🔍 Google検索: ${query.substring(0, 40)}...`)
    
    try {
      await page.goto(googleSearchUrl, { waitUntil: 'domcontentloaded', timeout: 60000 })
      await page.waitForTimeout(2000)

      // Google同意画面対応
      try {
        const consentButton = page.locator('#L2AGLb')
        if (await consentButton.count()) {
          await consentButton.first().click({ timeout: 3000 })
          await page.waitForLoadState('domcontentloaded', { timeout: 15000 })
          await page.waitForTimeout(1500)
        }
      } catch {}

      const rawHrefs = await page.$$eval('a', (anchors) =>
        anchors.map((a) => a.getAttribute('href') ?? '').filter((href) => href.length > 0)
      )

      for (const href of rawHrefs) {
        let candidate: string | null = null

        if (href.includes('tabelog.com') && href.startsWith('http')) {
          candidate = href
        } else if (href.startsWith('/url?')) {
          try {
            const u = new URL(`https://www.google.com${href}`)
            candidate = u.searchParams.get('q')
          } catch {
            candidate = null
          }
        }

        if (!candidate || !candidate.includes('tabelog.com')) continue

        const match = candidate.match(/(https?:\/\/(?:s\.)?tabelog\.com\/tokyo\/A\d+\/A\d+\/\d+\/?)/)
        if (match) {
          let url = match[1].replace(/\/?$/, '/').replace('s.tabelog.com', 'tabelog.com')
          
          // 住所検証
          try {
            const storeInfo = await fetchTabelogStoreInfo(context, url)
            const addrScore = calcAddressMatchScore(address, storeInfo.address, area)
            console.log(`  🧭 住所検証: ${storeInfo.address.substring(0, 30)}... (score: ${addrScore})`)
            
            if (addrScore >= 70) {
              console.log(`  ✅ 住所一致! URL: ${url}`)
              return { url, seatInfo: storeInfo.seatInfo }
            }
          } catch (e) {
            console.log(`  ⚠️  住所検証失敗: ${e}`)
          }
        }
      }
    } catch (e) {
      console.log(`  ⚠️  Google検索エラー: ${e}`)
    }
  }

  return { url: null, seatInfo: null }
}

// 席情報をパース
function parseSeatInfo(seatText: string | null): { hasCounter: boolean | null; counterSeats: number | null; totalSeats: number | null } {
  if (!seatText) {
    return { hasCounter: null, counterSeats: null, totalSeats: null }
  }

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

  const totalMatch = seatText.match(/(\d+)\s*席/)
  if (totalMatch) {
    totalSeats = parseInt(totalMatch[1])
  }

  return { hasCounter, counterSeats, totalSeats }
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

  const existingIds = new Set(results.map((r) => r.id))

  // ブラウザ起動（ボット対策、ヘッドレスモード）
  const browser = await chromium.launch({
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-blink-features=AutomationControlled',
      '--disable-dev-shm-usage',
    ],
  })
  
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    locale: 'ja-JP',
    viewport: { width: 1920, height: 1080 },
    extraHTTPHeaders: {
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
      'Accept-Language': 'ja-JP,ja;q=0.9,en-US;q=0.8,en;q=0.7',
      'Sec-Ch-Ua': '"Google Chrome";v="131", "Chromium";v="131"',
      'Sec-Ch-Ua-Mobile': '?0',
      'Sec-Ch-Ua-Platform': '"macOS"',
    },
  })

  // navigator.webdriverを隠す
  await context.addInitScript(() => {
    Object.defineProperty(navigator, 'webdriver', {
      get: () => undefined,
    })
  })

  const page = await context.newPage()

  let found = 0
  let withSeatInfo = 0

  console.log('\n🚀 スクレイピング開始...\n')

  for (let i = startIndex; i < restaurants.length; i++) {
    const r = restaurants[i]

    if (existingIds.has(r.id)) continue

    console.log(`[${i + 1}/${restaurants.length}] ${r.name}`)

    const { url, seatInfo } = await searchTabelogViaGoogle(page, r.name, r.area || '東京', r.address || '', context)

    const parsed = parseSeatInfo(seatInfo)

    const result: SeatResult = {
      id: r.id,
      name: r.name,
      tabelog_url: url,
      has_counter: parsed.hasCounter,
      counter_seats: parsed.counterSeats,
      total_seats: parsed.totalSeats,
      raw_seat_info: seatInfo,
    }

    if (url) {
      found++
      if (parsed.hasCounter !== null) {
        withSeatInfo++
        console.log(`  ✓ カウンター: ${parsed.hasCounter}, 席情報: ${seatInfo}`)
      } else if (seatInfo) {
        console.log(`  - 席情報あり: ${seatInfo}`)
      } else {
        console.log(`  - 席情報なし`)
      }
    } else {
      console.log(`  ✗ 店舗見つからず`)
    }

    results.push(result)

    // レート制限対策
    await page.waitForTimeout(3000 + Math.random() * 2000)

    // 途中保存
    if ((i + 1) % 10 === 0) {
      fs.writeFileSync(outputFile, JSON.stringify(results, null, 2))
      console.log(`\n💾 途中保存: ${i + 1}/${restaurants.length}, 発見: ${found}, 席情報: ${withSeatInfo}\n`)
    }
  }

  await browser.close()

  // 最終保存
  fs.writeFileSync(outputFile, JSON.stringify(results, null, 2))

  console.log(`\n✅ 完了!`)
  console.log(`   発見: ${found}/${restaurants.length - startIndex}件`)
  console.log(`   席情報取得: ${withSeatInfo}件`)
  console.log(`   出力: ${outputFile}`)
}

main().catch(console.error)
