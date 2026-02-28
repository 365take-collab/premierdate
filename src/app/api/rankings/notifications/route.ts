import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { isPremiumUser } from '@/lib/user-plan'
import crypto from 'crypto'

// 通知設定一覧取得
export async function GET(request: NextRequest) {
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

    const notifications = await prisma.ranking_notifications.findMany({
      where: {
        user_id: session.user.id,
      },
      orderBy: {
        created_at: 'desc',
      },
    })

    return NextResponse.json({ notifications }, { status: 200 })
  } catch (error) {
    console.error('Error fetching notifications:', error)
    return NextResponse.json(
      { error: '通知設定の取得に失敗しました' },
      { status: 500 }
    )
  }
}

// 通知設定作成・更新
export async function POST(request: NextRequest) {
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

    const body = await request.json()
    const { rankingType, filterValue, notificationType, isEnabled } = body

    if (!rankingType || !filterValue || !notificationType) {
      return NextResponse.json(
        { error: '必要なパラメータが不足しています' },
        { status: 400 }
      )
    }

    const notification = await prisma.ranking_notifications.upsert({
      where: {
        user_id_ranking_type_filter_value_notification_type: {
          user_id: session.user.id,
          ranking_type: rankingType,
          filter_value: filterValue,
          notification_type: notificationType,
        },
      },
      update: {
        is_enabled: isEnabled !== undefined ? isEnabled : true,
        updated_at: new Date(),
      },
      create: {
        id: crypto.randomUUID(),
        user_id: session.user.id,
        ranking_type: rankingType,
        filter_value: filterValue,
        notification_type: notificationType,
        is_enabled: isEnabled !== undefined ? isEnabled : true,
        updated_at: new Date(),
      },
    })

    return NextResponse.json({ notification }, { status: 200 })
  } catch (error) {
    console.error('Error saving notification:', error)
    return NextResponse.json(
      { error: '通知設定の保存に失敗しました' },
      { status: 500 }
    )
  }
}
