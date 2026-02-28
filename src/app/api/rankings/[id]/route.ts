import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { isPremiumUser } from '@/lib/user-plan'

// 保存済みランキング削除
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

    const { id } = await params

    // ユーザー所有確認
    const savedRanking = await prisma.saved_rankings.findUnique({
      where: { id },
    })

    if (!savedRanking) {
      return NextResponse.json(
        { error: 'ランキングが見つかりませんでした' },
        { status: 404 }
      )
    }

    if (savedRanking.user_id !== session.user.id) {
      return NextResponse.json(
        { error: '権限がありません' },
        { status: 403 }
      )
    }

    await prisma.saved_rankings.delete({
      where: { id },
    })

    return NextResponse.json({ message: '削除しました' }, { status: 200 })
  } catch (error) {
    console.error('Error deleting saved ranking:', error)
    return NextResponse.json(
      { error: 'ランキングの削除に失敗しました' },
      { status: 500 }
    )
  }
}
