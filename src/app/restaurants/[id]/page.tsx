'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useParams } from 'next/navigation'
import { useSession } from 'next-auth/react'
import LoadingSpinner from '@/components/LoadingSpinner'
import ErrorMessage from '@/components/ErrorMessage'
import Header from '@/components/Header'
import ReviewForm from '@/components/ReviewForm'
import FavoriteButton from '@/components/FavoriteButton'
import DateCourseForm from '@/components/DateCourseForm'
import {
  MapPin,
  Wallet,
  Star,
  Heart,
  Users,
  Clock,
  Crown,
  Lock,
  ExternalLink,
  Calendar,
  ChevronRight,
  Sparkles
} from 'lucide-react'

interface Restaurant {
  id: string
  name: string
  area: string
  address: string
  price_range: string
  atmosphere: string | null
  customer_segment: string | null
  side_by_side_seats: boolean
  hotel_distance_walk: number | null
  hotel_distance_train: number | null
  description: string | null
  image_url: string | null
  website_url: string | null
  reservation_url: string | null
  restaurant_purposes: Array<{
    purpose_categories: {
      name: string
    }
  }>
  reviews: Array<{
    id: string
    rating: number
    date_appropriateness: number
    review_text: string
    created_at: string
  }>
  avgRating: number
  avgDateAppropriateness: number
  isPremiumUser?: boolean
  _count: {
    reviews: number
    favorites: number
  }
}

const PRICE_RANGES = [
  { value: 'UNDER_3000', label: '3000円以下' },
  { value: 'BETWEEN_3000_5000', label: '3000-5000円' },
  { value: 'BETWEEN_5000_10000', label: '5000-10000円' },
  { value: 'OVER_10000', label: '10000円以上' },
]

export default function RestaurantDetailPage() {
  const params = useParams()
  const { data: session } = useSession()
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [userPlan, setUserPlan] = useState<'FREE' | 'PREMIUM_MONTHLY' | 'PREMIUM_YEARLY' | null>(null)

  const isPremium = userPlan === 'PREMIUM_MONTHLY' || userPlan === 'PREMIUM_YEARLY' || restaurant?.isPremiumUser

  useEffect(() => {
    if (params.id) {
      fetchRestaurant(params.id as string)
    }
  }, [params.id])

  useEffect(() => {
    if (session) {
      fetchUserPlan()
    } else {
      setUserPlan('FREE')
    }
  }, [session])

  const fetchUserPlan = async () => {
    try {
      const response = await fetch('/api/user/plan')
      if (response.ok) {
        const data = await response.json()
        setUserPlan(data.planType || 'FREE')
      } else {
        setUserPlan('FREE')
      }
    } catch (error) {
      console.error('Error fetching user plan:', error)
      setUserPlan('FREE')
    }
  }

  const fetchRestaurant = async (id: string) => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch(`/api/restaurants/${id}`)
      if (!response.ok) {
        if (response.status === 404) {
          throw new Error('店舗が見つかりませんでした')
        }
        throw new Error('店舗データの取得に失敗しました')
      }
      const data = await response.json()
      setRestaurant(data)
    } catch (error) {
      console.error('Error fetching restaurant:', error)
      setError(error instanceof Error ? error.message : 'エラーが発生しました')
    } finally {
      setLoading(false)
    }
  }

  const getPriceRangeLabel = (priceRange: string) => {
    const found = PRICE_RANGES.find((p) => p.value === priceRange)
    return found?.label || priceRange
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-white">
        <Header />
        <div className="container mx-auto px-4 py-20 flex items-center justify-center">
          <div className="text-center">
            <LoadingSpinner size="lg" />
            <p className="mt-4 text-gray-400">読み込み中...</p>
          </div>
        </div>
      </div>
    )
  }

  if (error || !restaurant) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-white">
        <Header />
        <div className="container mx-auto px-4 py-20">
          <ErrorMessage
            message={error || '店舗が見つかりませんでした'}
            onRetry={() => params.id && fetchRestaurant(params.id as string)}
          />
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      <Header />

      <main className="container mx-auto px-4 py-8">
        {/* パンくずリスト */}
        <nav className="flex items-center gap-2 text-sm text-gray-500 mb-6">
          <Link href="/" className="hover:text-[#d4af37] transition-colors">ホーム</Link>
          <ChevronRight className="w-4 h-4" />
          <Link href="/search" className="hover:text-[#d4af37] transition-colors">お店を探す</Link>
          <ChevronRight className="w-4 h-4" />
          <span className="text-gray-300">{restaurant.name}</span>
        </nav>

        {/* 店舗ヘッダー */}
        <div className="bg-[#111111] rounded-2xl overflow-hidden border border-[#2a2a2a] mb-8">
          {/* 画像エリア（将来用） */}
          {restaurant.image_url && (
            <div className="relative aspect-video max-h-64 overflow-hidden">
              <Image
                src={restaurant.image_url}
                alt={restaurant.name}
                fill
                sizes="(max-width: 768px) 100vw, 800px"
                className="object-cover"
                unoptimized
              />
            </div>
          )}
          
          <div className="p-6 md:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
              <div>
                <h1 className="text-2xl md:text-3xl font-bold mb-2">{restaurant.name}</h1>
                <div className="flex flex-wrap items-center gap-3 text-gray-400">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-4 h-4" />
                    <span>{restaurant.area}</span>
                  </div>
                  <span className="text-[#2a2a2a]">·</span>
                  <div className="flex items-center gap-1.5">
                    <Wallet className="w-4 h-4" />
                    <span>{getPriceRangeLabel(restaurant.price_range)}</span>
                  </div>
                </div>
              </div>
              <FavoriteButton restaurantId={restaurant.id} size="lg" />
            </div>

            {/* 用途タグ */}
            {restaurant.restaurant_purposes && restaurant.restaurant_purposes.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-6">
                {restaurant.restaurant_purposes.map((rp, idx) => (
                  <span key={idx} className="tag tag-gold">
                    {rp.purpose_categories.name}
                  </span>
                ))}
              </div>
            )}

            {/* 評価 */}
            {isPremium && restaurant.avgRating > 0 && (
              <div className="flex items-center gap-6 mb-6 p-4 bg-[#1a1a1a] rounded-xl">
                <div className="text-center">
                  <div className="flex items-center gap-1 justify-center mb-1">
                    <Star className="w-5 h-5 fill-[#d4af37] text-[#d4af37]" />
                    <span className="text-2xl font-bold">{restaurant.avgRating.toFixed(1)}</span>
                  </div>
                  <p className="text-xs text-gray-400">総合評価</p>
                </div>
                <div className="w-px h-10 bg-[#2a2a2a]" />
                <div className="text-center">
                  <div className="flex items-center gap-1 justify-center mb-1">
                    <Heart className="w-5 h-5 fill-[#c9787c] text-[#c9787c]" />
                    <span className="text-2xl font-bold">{restaurant.avgDateAppropriateness.toFixed(1)}</span>
                  </div>
                  <p className="text-xs text-gray-400">デート適性</p>
                </div>
                <div className="w-px h-10 bg-[#2a2a2a]" />
                <div className="text-center">
                  <p className="text-2xl font-bold">{restaurant._count.reviews}</p>
                  <p className="text-xs text-gray-400">レビュー数</p>
                </div>
              </div>
            )}

            {/* 説明 */}
            {restaurant.description && (
              <p className="text-gray-300 leading-relaxed mb-6">{restaurant.description}</p>
            )}

            {/* アクションボタン */}
            <div className="flex flex-wrap gap-3">
              {restaurant.reservation_url && (
                <a
                  href={restaurant.reservation_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-premium flex items-center gap-2"
                >
                  <Calendar className="w-4 h-4" />
                  予約する
                </a>
              )}
              {restaurant.website_url && (
                <a
                  href={restaurant.website_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-6 py-2.5 border border-[#2a2a2a] rounded-lg hover:border-[#d4af37]/50 hover:bg-[#1a1a1a] transition"
                >
                  <ExternalLink className="w-4 h-4" />
                  公式サイト
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {/* 左カラム：デート特化情報 */}
          <div className="md:col-span-2 space-y-8">
            {/* デート特化情報 */}
            <section className="bg-[#111111] rounded-2xl p-6 md:p-8 border border-[#2a2a2a]">
              <div className="flex items-center gap-2 mb-6">
                <Sparkles className="w-5 h-5 text-[#d4af37]" />
                <h2 className="text-xl font-bold">デート特化情報</h2>
                {!isPremium && (
                  <span className="ml-auto tag tag-gold text-xs">
                    <Lock className="w-3 h-3 mr-1" />
                    PRO
                  </span>
                )}
              </div>

              {isPremium ? (
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="bg-[#1a1a1a] rounded-xl p-4 flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-[#c9787c]/20 flex items-center justify-center flex-shrink-0">
                      <Heart className="w-5 h-5 text-[#c9787c]" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-400 mb-1">横並び席</p>
                      <p className="font-bold">{restaurant.side_by_side_seats ? 'あり' : 'なし'}</p>
                    </div>
                  </div>

                  {restaurant.customer_segment && (
                    <div className="bg-[#1a1a1a] rounded-xl p-4 flex items-start gap-3">
                      <div className="w-10 h-10 rounded-lg bg-[#d4af37]/20 flex items-center justify-center flex-shrink-0">
                        <Users className="w-5 h-5 text-[#d4af37]" />
                      </div>
                      <div>
                        <p className="text-sm text-gray-400 mb-1">客層</p>
                        <p className="font-bold">{restaurant.customer_segment}</p>
                      </div>
                    </div>
                  )}

                  {restaurant.atmosphere && (
                    <div className="bg-[#1a1a1a] rounded-xl p-4 flex items-start gap-3">
                      <div className="w-10 h-10 rounded-lg bg-[#d4af37]/20 flex items-center justify-center flex-shrink-0">
                        <Sparkles className="w-5 h-5 text-[#d4af37]" />
                      </div>
                      <div>
                        <p className="text-sm text-gray-400 mb-1">雰囲気</p>
                        <p className="font-bold">{restaurant.atmosphere}</p>
                      </div>
                    </div>
                  )}

                  {restaurant.hotel_distance_walk && (
                    <div className="bg-[#1a1a1a] rounded-xl p-4 flex items-start gap-3">
                      <div className="w-10 h-10 rounded-lg bg-[#d4af37]/20 flex items-center justify-center flex-shrink-0">
                        <Clock className="w-5 h-5 text-[#d4af37]" />
                      </div>
                      <div>
                        <p className="text-sm text-gray-400 mb-1">ホテルまでの距離</p>
                        <p className="font-bold">
                          徒歩{restaurant.hotel_distance_walk}分
                          {restaurant.hotel_distance_train && ` / 電車${restaurant.hotel_distance_train}分`}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Lock className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                  <h3 className="font-bold mb-2">デート特化情報を見る</h3>
                  <p className="text-gray-400 text-sm mb-6">
                    横並び席・客層・雰囲気・ホテル距離などの詳細情報
                  </p>
                  <Link href="/subscription" className="btn-premium">
                    <Crown className="w-4 h-4 mr-2" />
                    7日間無料で試す
                  </Link>
                </div>
              )}
            </section>

            {/* デートコース提案 */}
            <section className="bg-[#111111] rounded-2xl p-6 md:p-8 border border-[#2a2a2a]">
              <DateCourseForm
                restaurantId={restaurant.id}
                restaurantName={restaurant.name}
              />
            </section>

            {/* レビューセクション */}
            <section className="bg-[#111111] rounded-2xl p-6 md:p-8 border border-[#2a2a2a]">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold">レビュー</h2>
                <span className="text-gray-400 text-sm">{restaurant._count.reviews}件</span>
              </div>

              {/* レビュー投稿フォーム */}
              <div className="mb-8">
                <ReviewForm
                  restaurantId={restaurant.id}
                  onReviewSubmitted={() => {
                    if (params.id) {
                      fetchRestaurant(params.id as string)
                    }
                  }}
                />
              </div>

              {/* レビュー一覧 */}
              {isPremium ? (
                restaurant.reviews.length === 0 ? (
                  <div className="text-center py-8 text-gray-400">
                    <p>まだレビューがありません</p>
                    <p className="text-sm mt-1">最初のレビューを書いてみませんか？</p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {restaurant.reviews.map((review) => (
                      <div key={review.id} className="border-b border-[#2a2a2a] pb-6 last:border-0">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-4">
                            <div className="flex items-center gap-1">
                              <Star className="w-4 h-4 fill-[#d4af37] text-[#d4af37]" />
                              <span className="font-bold">{review.rating}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Heart className="w-4 h-4 fill-[#c9787c] text-[#c9787c]" />
                              <span className="font-bold">{review.date_appropriateness}</span>
                            </div>
                          </div>
                          <span className="text-sm text-gray-500">
                            {new Date(review.created_at).toLocaleDateString('ja-JP')}
                          </span>
                        </div>
                        <p className="text-gray-300 leading-relaxed">{review.review_text}</p>
                      </div>
                    ))}
                  </div>
                )
              ) : (
                <div className="text-center py-8">
                  <Lock className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                  <h3 className="font-bold mb-2">レビューを閲覧</h3>
                  <p className="text-gray-400 text-sm mb-6">
                    {restaurant._count.reviews}件のレビューとデート適性評価を確認できます
                  </p>
                  <Link href="/subscription" className="btn-premium">
                    <Crown className="w-4 h-4 mr-2" />
                    7日間無料で試す
                  </Link>
                </div>
              )}
            </section>
          </div>

          {/* 右カラム：基本情報 */}
          <div className="space-y-6">
            <div className="bg-[#111111] rounded-2xl p-6 border border-[#2a2a2a] sticky top-24">
              <h3 className="font-bold mb-4">基本情報</h3>
              <dl className="space-y-4 text-sm">
                <div>
                  <dt className="text-gray-500 mb-1">住所</dt>
                  <dd className="text-gray-300">{restaurant.address}</dd>
                </div>
                <div>
                  <dt className="text-gray-500 mb-1">エリア</dt>
                  <dd className="text-gray-300">{restaurant.area}</dd>
                </div>
                <div>
                  <dt className="text-gray-500 mb-1">価格帯</dt>
                  <dd className="text-gray-300">{getPriceRangeLabel(restaurant.price_range)}</dd>
                </div>
              </dl>

              {/* 予約ボタン */}
              {restaurant.reservation_url && (
                <a
                  href={restaurant.reservation_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-premium w-full mt-6 flex items-center justify-center gap-2"
                >
                  <Calendar className="w-4 h-4" />
                  予約する
                </a>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
