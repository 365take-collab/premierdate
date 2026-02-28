import 'dotenv/config'
import { prisma } from '../src/lib/prisma'
import * as fs from 'fs'

interface SeatResult {
  id: string
  name: string
  tabelog_url: string | null
  has_counter: boolean | null
  counter_seats: number | null
  total_seats: number | null
  raw_seat_info: string | null
}

async function main() {
  const inputFile = process.argv[2] || 'seat_results.json'
  
  console.log(`📥 席情報をインポートします: ${inputFile}\n`)
  
  const data: SeatResult[] = JSON.parse(fs.readFileSync(inputFile, 'utf-8'))
  console.log(`📊 対象: ${data.length}件`)
  
  let updated = 0
  let withCounter = 0
  let withoutCounter = 0
  
  for (const item of data) {
    if (item.has_counter !== null) {
      await prisma.restaurants.update({
        where: { id: item.id },
        data: {
          side_by_side_seats: item.has_counter,
          updated_at: new Date(),
        },
      })
      
      updated++
      if (item.has_counter) {
        withCounter++
      } else {
        withoutCounter++
      }
    }
  }
  
  console.log('\n✅ インポート完了!')
  console.log(`   更新: ${updated}件`)
  console.log(`   カウンターあり: ${withCounter}件`)
  console.log(`   カウンターなし: ${withoutCounter}件`)
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
