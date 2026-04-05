import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'

// Utage決済との連携用のエンドポイント（プレースホルダー）
// 実際のUtage API連携は後で実装

export async function POST(request: NextRequest) {
  try {
    // 認証チェック
    const session = await getServerSession(authOptions)
    if (!session || !session.user?.id) {
      return NextResponse.json(
        { error: 'ログインが必要です' },
        { status: 401 }
      )
    }

    const { planType, paymentToken } = await request.json()

    // バリデーション
    if (!planType || !['PREMIUM_MONTHLY', 'PREMIUM_YEARLY'].includes(planType)) {
      return NextResponse.json(
        { error: '有効なプランタイプを指定してください' },
        { status: 400 }
      )
    }

    // TODO: Utage APIとの連携
    // 1. paymentTokenを使用してUtageで決済を確認
    // 2. 決済が成功した場合、ユーザーのプランを更新
    // 3. 決済情報を保存

    if (!paymentToken) {
      return NextResponse.json(
        { error: '決済トークンが必要です' },
        { status: 400 }
      )
    }

    return NextResponse.json(
      {
        error: '決済確認が未実装のため、このエンドポイントは現在利用できません。checkout セッション経由の決済フローを使用してください。',
      },
      { status: 501 }
    )
  } catch (error) {
    console.error('Error upgrading subscription:', error)
    return NextResponse.json(
      { error: 'プランのアップグレードに失敗しました' },
      { status: 500 }
    )
  }
}

