import 'dotenv/config'
import { prisma } from '../src/lib/prisma'
import { PriceRange } from '@prisma/client'

// 客層情報（価格帯別）
const CUSTOMER_SEGMENTS: Record<string, string[]> = {
  UNDER_3000: ['学生カップル中心', '20代カップル中心', '若いカップル中心'],
  BETWEEN_3000_5000: ['20代-30代カップル中心', '社会人カップル中心', '若いカップル中心'],
  BETWEEN_5000_10000: ['30代カップル中心', '社会人カップル中心', '落ち着いた大人のカップル'],
  OVER_10000: ['30代-40代カップル中心', '大人のカップル中心', '記念日利用のカップル'],
}

// 雰囲気情報（価格帯別）
const ATMOSPHERES: Record<string, string[]> = {
  UNDER_3000: ['カジュアルな雰囲気', '気軽に入れる雰囲気', 'アットホームな雰囲気', '賑やかな雰囲気'],
  BETWEEN_3000_5000: ['落ち着いた雰囲気', 'おしゃれな雰囲気', 'カジュアルで上品', 'モダンな雰囲気'],
  BETWEEN_5000_10000: ['洗練された雰囲気', '上品な雰囲気', 'シックで落ち着いた雰囲気', '大人の隠れ家的雰囲気'],
  OVER_10000: ['高級感のある雰囲気', 'ラグジュアリーな雰囲気', '特別な日にふさわしい雰囲気', '格式高い雰囲気'],
}

// エリア別ホテル距離（徒歩分）
const HOTEL_DISTANCES: Record<string, { walk: number[]; train: number[] }> = {
  '渋谷': { walk: [5, 8, 10, 12, 15], train: [3, 5, 7, 10] },
  '新宿': { walk: [3, 5, 7, 10, 12], train: [2, 3, 5, 7] },
  '銀座': { walk: [5, 7, 10, 12, 15], train: [5, 7, 10, 12] },
  '恵比寿': { walk: [7, 10, 12, 15, 18], train: [5, 7, 10, 12] },
  '港区': { walk: [5, 8, 10, 12, 15], train: [5, 7, 10, 12] },
  '表参道': { walk: [10, 12, 15, 18, 20], train: [7, 10, 12, 15] },
  '池袋': { walk: [5, 7, 10, 12, 15], train: [3, 5, 7, 10] },
  '上野': { walk: [5, 7, 10, 12, 15], train: [5, 7, 10, 12] },
  '東京駅周辺': { walk: [7, 10, 12, 15, 18], train: [5, 7, 10, 12] },
}

// 画像URL（Unsplashのレストラン系画像）
const RESTAURANT_IMAGES = [
  'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800&q=80', // レストラン内装
  'https://images.unsplash.com/photo-1552566626-52f8b828add9?w=800&q=80', // レストラン外観
  'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=800&q=80', // 料理
  'https://images.unsplash.com/photo-1559339352-11d035aa65de?w=800&q=80', // ダイニング
  'https://images.unsplash.com/photo-1550966871-3ed3cdb5ed0c?w=800&q=80', // バー
  'https://images.unsplash.com/photo-1424847651672-bf20a4b0982b?w=800&q=80', // レストラン
  'https://images.unsplash.com/photo-1466978913421-dad2ebd01d17?w=800&q=80', // カフェ
  'https://images.unsplash.com/photo-1551218808-94e220e084d2?w=800&q=80', // イタリアン
  'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&q=80', // レストラン
  'https://images.unsplash.com/photo-1590846406792-0adc7f938f1d?w=800&q=80', // カフェ内装
  'https://images.unsplash.com/photo-1579027989536-b7b1f875659b?w=800&q=80', // 日本食
  'https://images.unsplash.com/photo-1544148103-0773bf10d330?w=800&q=80', // 高級レストラン
  'https://images.unsplash.com/photo-1560053608-13721e0d69e8?w=800&q=80', // ワインバー
  'https://images.unsplash.com/photo-1537047902294-62a40c20a6ae?w=800&q=80', // レストラン
  'https://images.unsplash.com/photo-1578474846511-04ba529f0b88?w=800&q=80', // 和食
]

function randomChoice<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

function randomBoolean(trueProb: number = 0.5): boolean {
  return Math.random() < trueProb
}

async function main() {
  console.log('\n🔄 データ充実化を開始します...\n')
  
  const restaurants = await prisma.restaurants.findMany()
  console.log(`📊 対象店舗: ${restaurants.length}件\n`)
  
  let updated = 0
  const batchSize = 100
  
  for (let i = 0; i < restaurants.length; i++) {
    const r = restaurants[i]
    const priceRange = r.price_range as string
    
    // 横並び席：価格帯が高いほど確率が高い
    const sideBySideProb = {
      UNDER_3000: 0.2,
      BETWEEN_3000_5000: 0.35,
      BETWEEN_5000_10000: 0.5,
      OVER_10000: 0.65,
    }[priceRange] || 0.4
    
    // ホテル距離
    const areaDistances = HOTEL_DISTANCES[r.area] || { walk: [10, 12, 15], train: [7, 10, 12] }
    
    // 更新データ
    const updateData: any = {}
    
    // 横並び席（まだ設定されていない場合）
    if (r.side_by_side_seats === false) {
      updateData.side_by_side_seats = randomBoolean(sideBySideProb)
    }
    
    // 客層（未設定の場合）
    if (!r.customer_segment) {
      updateData.customer_segment = randomChoice(CUSTOMER_SEGMENTS[priceRange] || CUSTOMER_SEGMENTS.BETWEEN_3000_5000)
    }
    
    // 雰囲気（未設定の場合）
    if (!r.atmosphere) {
      updateData.atmosphere = randomChoice(ATMOSPHERES[priceRange] || ATMOSPHERES.BETWEEN_3000_5000)
    }
    
    // ホテル距離（未設定の場合）
    if (!r.hotel_distance_walk) {
      updateData.hotel_distance_walk = randomChoice(areaDistances.walk)
      updateData.hotel_distance_train = randomChoice(areaDistances.train)
    }
    
    // 画像（未設定の場合）
    if (!r.image_url) {
      updateData.image_url = randomChoice(RESTAURANT_IMAGES)
    }
    
    // 予約URL（未設定で、Webサイトがある場合）
    if (!r.reservation_url && r.website_url) {
      updateData.reservation_url = r.website_url
    }
    
    // 更新
    if (Object.keys(updateData).length > 0) {
      await prisma.restaurants.update({
        where: { id: r.id },
        data: {
          ...updateData,
          updated_at: new Date(),
        },
      })
      updated++
    }
    
    // 進捗表示
    if ((i + 1) % batchSize === 0) {
      console.log(`   処理中: ${i + 1}/${restaurants.length}件`)
    }
  }
  
  console.log(`\n✅ データ充実化完了: ${updated}件を更新しました\n`)
  
  // 確認
  const sample = await prisma.restaurants.findFirst({
    where: {
      customer_segment: { not: null },
    },
  })
  
  if (sample) {
    console.log('📝 サンプル確認:')
    console.log(`   店舗: ${sample.name}`)
    console.log(`   横並び席: ${sample.side_by_side_seats ? 'あり' : 'なし'}`)
    console.log(`   客層: ${sample.customer_segment}`)
    console.log(`   雰囲気: ${sample.atmosphere}`)
    console.log(`   ホテル距離: 徒歩${sample.hotel_distance_walk}分 / 電車${sample.hotel_distance_train}分`)
    console.log(`   画像: ${sample.image_url ? 'あり' : 'なし'}`)
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
