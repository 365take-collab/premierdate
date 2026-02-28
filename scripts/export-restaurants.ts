import 'dotenv/config'
import { prisma } from '../src/lib/prisma'
import * as fs from 'fs'

async function main() {
  console.log('📤 店舗リストをエクスポートします...\n')
  
  const restaurants = await prisma.restaurants.findMany({
    select: {
      id: true,
      name: true,
      area: true,
      address: true,
    },
  })
  
  console.log(`📊 店舗数: ${restaurants.length}件`)
  
  // JSON出力
  const output = restaurants.map(r => ({
    id: r.id,
    name: r.name,
    area: r.area || '',
    address: r.address || '',
  }))
  
  fs.writeFileSync('restaurants.json', JSON.stringify(output, null, 2))
  console.log('✅ restaurants.json に出力しました')
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
