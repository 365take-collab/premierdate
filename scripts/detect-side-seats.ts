import 'dotenv/config'
import { prisma } from '../src/lib/prisma'

// 横並び席を示すキーワード
const SIDE_BY_SIDE_KEYWORDS = [
  'カウンター',
  'カウンター席',
  'counter',
  '横並び',
  'L字カウンター',
  'オープンキッチン',
  'バーカウンター',
]

// 横並び席がない可能性を示すキーワード
const NO_SIDE_KEYWORDS = [
  'テーブル席のみ',
  '個室のみ',
  '完全個室',
]

async function main() {
  console.log('\n🔍 横並び席情報を検出します...\n')
  
  const restaurants = await prisma.restaurants.findMany({
    include: {
      reviews: true,
    },
  })
  
  console.log(`📊 対象店舗: ${restaurants.length}件\n`)
  
  let detected = 0
  let withSideSeat = 0
  let withoutSideSeat = 0
  
  for (const r of restaurants) {
    // 説明文とレビューテキストを結合
    const allText = [
      r.description || '',
      r.name || '',
      ...r.reviews.map(rev => rev.review_text || ''),
    ].join(' ').toLowerCase()
    
    // キーワード検索
    const hasSideKeyword = SIDE_BY_SIDE_KEYWORDS.some(kw => 
      allText.includes(kw.toLowerCase())
    )
    const hasNoSideKeyword = NO_SIDE_KEYWORDS.some(kw => 
      allText.includes(kw.toLowerCase())
    )
    
    let sideBySideSeats: boolean | null = null
    
    if (hasSideKeyword && !hasNoSideKeyword) {
      sideBySideSeats = true
      withSideSeat++
    } else if (hasNoSideKeyword && !hasSideKeyword) {
      sideBySideSeats = false
      withoutSideSeat++
    }
    
    // 検出できた場合のみ更新
    if (sideBySideSeats !== null) {
      await prisma.restaurants.update({
        where: { id: r.id },
        data: {
          side_by_side_seats: sideBySideSeats,
          updated_at: new Date(),
        },
      })
      detected++
    }
  }
  
  console.log('✅ 検出完了!')
  console.log(`   - キーワードから検出: ${detected}件`)
  console.log(`   - 横並び席あり: ${withSideSeat}件`)
  console.log(`   - 横並び席なし: ${withoutSideSeat}件`)
  console.log(`   - 判定できず（ランダム維持）: ${restaurants.length - detected}件`)
  
  // サンプル表示
  const samples = await prisma.restaurants.findMany({
    where: { side_by_side_seats: true },
    take: 5,
    include: { reviews: true },
  })
  
  console.log('\n📝 横並び席ありと判定された店舗（サンプル）:')
  samples.forEach((s, i) => {
    console.log(`   ${i+1}. ${s.name}`)
  })
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
