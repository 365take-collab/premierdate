import 'dotenv/config'
import { randomUUID } from 'crypto'
import { prisma } from '../src/lib/prisma'

/**
 * 店舗に用途カテゴリを追加するスクリプト
 * 既存の店舗に、ランダムに用途カテゴリを追加します
 */
async function addPurposesToRestaurants() {
  console.log('🌱 店舗に用途カテゴリを追加開始...')

  try {
    // 用途カテゴリを取得
    const purposeCategories = await prisma.purpose_categories.findMany({
      where: {
        is_active: true,
      },
    })

    if (purposeCategories.length === 0) {
      console.error('❌ 用途カテゴリが存在しません。先にシードスクリプトを実行してください。')
      process.exit(1)
    }

    console.log(`✅ 用途カテゴリ: ${purposeCategories.length}件`)

    // すべての店舗を取得
    const restaurants = await prisma.restaurants.findMany({
      where: {
        is_active: true,
      },
      include: {
        restaurant_purposes: {
          include: {
            purpose_categories: true,
          },
        },
      },
    })

    console.log(`📊 店舗数: ${restaurants.length}件`)

    let addedCount = 0
    let skippedCount = 0

    for (const restaurant of restaurants) {
      // 既存の用途カテゴリ名を取得
      const existingPurposeNames = restaurant.restaurant_purposes.map(
        (rp) => rp.purpose_categories.name
      )

      // 各用途カテゴリに対して、ランダムに追加するかどうかを決定
      for (const purposeCategory of purposeCategories) {
        // 既に関連付けられている場合はスキップ
        if (existingPurposeNames.includes(purposeCategory.name)) {
          continue
        }

        // ランダムに追加（50%の確率で追加）
        // ただし、「カジュアルデート」は既に全店舗に追加されているので、他のカテゴリを追加
        if (Math.random() < 0.5) {
          try {
            await prisma.restaurant_purposes.create({
              data: {
                id: randomUUID(),
                restaurant_id: restaurant.id,
                purpose_category_id: purposeCategory.id,
                priority: 0,
                created_at: new Date(),
              },
            })
            addedCount++
          } catch (error) {
            // 既に存在する場合はスキップ
            skippedCount++
          }
        }
      }
    }

    console.log('\n🎉 用途カテゴリの追加が完了しました！')
    console.log(`📊 結果:`)
    console.log(`  - 追加: ${addedCount}件`)
    console.log(`  - スキップ（既存）: ${skippedCount}件`)
    console.log(`  - 合計店舗数: ${restaurants.length}件`)
  } catch (error) {
    console.error('❌ エラーが発生しました:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

// メイン処理
addPurposesToRestaurants()
  .catch((e) => {
    console.error('❌ 処理中にエラーが発生しました:', e)
    process.exit(1)
  })
