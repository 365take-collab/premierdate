import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { isPremiumUser } from '@/lib/user-plan'

// 保存済みランキング一覧取得
export async function GET(request: NextRequest) {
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

    const savedRankings = await prisma.saved_rankings.findMany({
      where: {
        user_id: session.user.id,
      },
      orderBy: {
        updated_at: 'desc',
      },
    })

    return NextResponse.json({ savedRankings }, { status: 200 })
  } catch (error) {
    console.error('Error fetching saved rankings:', error)
    return NextResponse.json(
      { error: 'ランキングの取得に失敗しました' },
      { status: 500 }
    )
  }
}
