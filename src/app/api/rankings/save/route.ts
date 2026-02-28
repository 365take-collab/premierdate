import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { isPremiumUser } from '@/lib/user-plan'
import crypto from 'crypto'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || !session.user?.id) {
      return NextResponse.json(
        { error: 'ログインが必要です' },
        { status: 401 }
      )
    }

    // プレミアムチェック
    const isPremium = await isPremiumUser()
    if (!isPremium) {
      return NextResponse.json(
        { error: 'この機能はプレミアムプラン限定です' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const { name, rankingType, filterValue, sortOrder, restaurantIds } = body

    if (!name || !rankingType || !filterValue || !sortOrder || !restaurantIds) {
      return NextResponse.json(
        { error: '必要なパラメータが不足しています' },
        { status: 400 }
      )
    }

    const savedRanking = await prisma.saved_rankings.create({
      data: {
        id: crypto.randomUUID(),
        user_id: session.user.id,
        name,
        ranking_type: rankingType,
        filter_value: filterValue,
        sort_order: sortOrder,
        restaurant_ids: restaurantIds,
        updated_at: new Date(),
      },
    })

    return NextResponse.json({ savedRanking }, { status: 201 })
  } catch (error) {
    console.error('Error saving ranking:', error)
    return NextResponse.json(
      { error: 'ランキングの保存に失敗しました' },
      { status: 500 }
    )
  }
}
