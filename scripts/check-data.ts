import 'dotenv/config'
import { prisma } from '../src/lib/prisma'

async function main() {
  console.log('\n📊 プレミアデート データ状況レポート\n')
  console.log('='.repeat(50))
  
  // 店舗数
  const restaurantCount = await prisma.restaurants.count()
  const restaurants = await prisma.restaurants.findMany({
    include: {
      restaurant_purposes: { include: { purpose_categories: true } },
      reviews: true,
    },
    take: 20
  })
  
  console.log(`\n🏪 店舗データ: ${restaurantCount}件`)
  
  // 店舗の詳細情報の充実度
  let withImage = 0, withWebsite = 0, withReservation = 0, withDescription = 0
  let withSideBySide = 0, withCustomerSegment = 0, withHotelDistance = 0, withAtmosphere = 0
  
  for (const r of restaurants) {
    if (r.image_url) withImage++
    if (r.website_url) withWebsite++
    if (r.reservation_url) withReservation++
    if (r.description) withDescription++
    if (r.side_by_side_seats !== null) withSideBySide++
    if (r.customer_segment) withCustomerSegment++
    if (r.hotel_distance_walk) withHotelDistance++
    if (r.atmosphere) withAtmosphere++
  }
  
  const total = Math.max(restaurants.length, 1)
  console.log(`   - 画像あり: ${withImage}/${total}`)
  console.log(`   - 説明文あり: ${withDescription}/${total}`)
  console.log(`   - Webサイトあり: ${withWebsite}/${total}`)
  console.log(`   - 予約URLあり: ${withReservation}/${total}`)
  console.log(`   - 横並び席情報: ${withSideBySide}/${total}`)
  console.log(`   - 客層情報: ${withCustomerSegment}/${total}`)
  console.log(`   - ホテル距離: ${withHotelDistance}/${total}`)
  console.log(`   - 雰囲気情報: ${withAtmosphere}/${total}`)
  
  // 用途カテゴリ
  const purposeCount = await prisma.purpose_categories.count()
  const purposes = await prisma.purpose_categories.findMany()
  console.log(`\n📋 用途カテゴリ: ${purposeCount}件`)
  purposes.forEach(p => console.log(`   - ${p.name}`))
  
  // レビュー
  const reviewCount = await prisma.reviews.count()
  console.log(`\n⭐ レビュー: ${reviewCount}件`)
  
  // ユーザー
  const userCount = await prisma.users.count()
  console.log(`\n👤 ユーザー: ${userCount}件`)
  
  // エリア分布
  const areas = await prisma.restaurants.groupBy({
    by: ['area'],
    _count: true,
  })
  console.log(`\n📍 エリア分布:`)
  areas.forEach(a => console.log(`   - ${a.area}: ${a._count}件`))
  
  // 価格帯分布
  const prices = await prisma.restaurants.groupBy({
    by: ['price_range'],
    _count: true,
  })
  console.log(`\n💰 価格帯分布:`)
  prices.forEach(p => console.log(`   - ${p.price_range}: ${p._count}件`))
  
  // サンプル店舗表示
  console.log(`\n🔍 サンプル店舗（最大5件）:`)
  restaurants.slice(0, 5).forEach((r, i) => {
    console.log(`   ${i+1}. ${r.name} (${r.area})`)
    console.log(`      価格: ${r.price_range}, 横並び: ${r.side_by_side_seats ? 'あり' : 'なし'}`)
    console.log(`      用途: ${r.restaurant_purposes.map(rp => rp.purpose_categories.name).join(', ') || 'なし'}`)
    console.log(`      レビュー: ${r.reviews.length}件`)
  })
  
  console.log('\n' + '='.repeat(50))
  console.log('📊 レポート完了\n')
}

main().catch(console.error).finally(() => prisma.$disconnect())
