import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { isPremiumUser } from '@/lib/user-plan'

// 通知設定削除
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

    const isPremium = await isPremiumUser()
    if (!isPremium) {
      return NextResponse.json(
        { error: 'この機能はプレミアムプラン限定です' },
        { status: 403 }
      )
    }

    const { id } = await params

    const notification = await prisma.ranking_notifications.findUnique({
      where: { id },
    })

    if (!notification) {
      return NextResponse.json(
        { error: '通知設定が見つかりませんでした' },
        { status: 404 }
      )
    }

    if (notification.user_id !== session.user.id) {
      return NextResponse.json(
        { error: '権限がありません' },
        { status: 403 }
      )
    }

    await prisma.ranking_notifications.delete({
      where: { id },
    })

    return NextResponse.json({ message: '削除しました' }, { status: 200 })
  } catch (error) {
    console.error('Error deleting notification:', error)
    return NextResponse.json(
      { error: '通知設定の削除に失敗しました' },
      { status: 500 }
    )
  }
}
