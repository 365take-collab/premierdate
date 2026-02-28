'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import FavoriteButton from './FavoriteButton'
import { 
  MapPin, 
  Star, 
  Users, 
  Heart, 
  Clock, 
  Crown,
  Lock,
  ChevronRight
} from 'lucide-react'

interface RestaurantCardProps {
  restaurant: {
    id: string
    name: string
    area: string
    price_range: string
    image_url: string | null
    side_by_side_seats?: boolean
    customer_segment?: string | null
    hotel_distance_walk?: number | null
    restaurant_purposes?: Array<{
      purpose_categories: {
        name: string
      }
    }>
    restaurantPurposes?: Array<{
      purposeCategory: {
        name: string
      }
    }>
    _count: {
      reviews: number
      favorites: number
    }
    avgRating?: number
    isPremiumUser?: boolean
  }
  rank?: number
  getPriceRangeLabel: (priceRange: string) => string
  compact?: boolean
}

export default function RestaurantCard({ restaurant, rank, getPriceRangeLabel, compact = false }: RestaurantCardProps) {
  const [userPlan, setUserPlan] = useState<'FREE' | 'PREMIUM_MONTHLY' | 'PREMIUM_YEARLY' | null>(null)
  const isPremium = userPlan === 'PREMIUM_MONTHLY' || userPlan === 'PREMIUM_YEARLY' || restaurant.isPremiumUser

  useEffect(() => {
    fetchUserPlan()
  }, [])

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

  const purposes = restaurant.restaurant_purposes || restaurant.restaurantPurposes || []

  return (
    <Link
      href={`/restaurants/${restaurant.id}`}
      className="group block bg-[#1a1a1a] rounded-xl overflow-hidden border border-[#2a2a2a] hover:border-[#d4af37]/50 transition-all duration-300 hover:shadow-[0_8px_40px_rgba(212,175,55,0.1)]"
    >
      <div className={`flex ${compact ? 'gap-3 p-3' : 'gap-4 p-4'}`}>
        {/* 画像 */}
        <div className={`relative ${compact ? 'w-24 h-24' : 'w-32 h-32 md:w-36 md:h-36'} flex-shrink-0 bg-[#111111] overflow-hidden rounded-lg`}>
          {restaurant.image_url ? (
            <Image
              src={restaurant.image_url}
              alt={restaurant.name}
              fill
              sizes="(max-width: 768px) 128px, 144px"
              className="object-cover group-hover:scale-105 transition-transform duration-500"
              unoptimized
            />
          ) : (
            <div className="w-full h-full bg-[#111111] flex items-center justify-center text-[#333333]">
              <MapPin className="w-8 h-8" />
            </div>
          )}
          
          {/* ランキングバッジ */}
          {rank !== undefined && rank <= 3 && (
            <div className={`absolute top-2 left-2 ${
              rank === 1 ? 'rank-badge rank-1' :
              rank === 2 ? 'rank-badge rank-2' :
              'rank-badge rank-3'
            }`}>
              {rank}
            </div>
          )}
          {rank !== undefined && rank > 3 && (
            <div className="absolute top-2 left-2 bg-[#1a1a1a]/80 backdrop-blur-sm text-white text-xs font-bold px-2 py-1 rounded">
              {rank}位
            </div>
          )}
        </div>

        {/* 店舗情報 */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* ヘッダー */}
          <div className="flex items-start justify-between gap-2 mb-2">
            <h3 className={`font-bold text-white line-clamp-1 group-hover:text-[#d4af37] transition-colors ${compact ? 'text-base' : 'text-lg'}`}>
              {restaurant.name}
            </h3>
            <div className="flex-shrink-0" onClick={(e) => e.preventDefault()}>
              <FavoriteButton restaurantId={restaurant.id} size={compact ? 'sm' : 'md'} />
            </div>
          </div>

          {/* エリア・価格帯 */}
          <div className="flex items-center gap-2 text-gray-400 text-sm mb-2">
            <MapPin className="w-3.5 h-3.5" />
            <span>{restaurant.area}</span>
            <span className="text-[#2a2a2a]">·</span>
            <span>{getPriceRangeLabel(restaurant.price_range)}</span>
          </div>

          {/* 評価・レビュー */}
          <div className="flex items-center gap-3 mb-3">
            {restaurant.avgRating !== undefined && restaurant.avgRating > 0 ? (
              <div className="flex items-center gap-1.5">
                <Star className="w-4 h-4 fill-[#d4af37] text-[#d4af37]" />
                <span className="text-white font-bold">{restaurant.avgRating.toFixed(1)}</span>
              </div>
            ) : null}
            <span className="text-gray-500 text-sm">
              {restaurant._count.reviews > 0 ? `${restaurant._count.reviews}件のレビュー` : 'レビューなし'}
            </span>
          </div>

          {/* 用途タグ */}
          {purposes.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-3">
              {purposes.slice(0, 3).map((rp, idx) => (
                <span
                  key={idx}
                  className="tag tag-gold text-[10px]"
                >
                  {(rp as any).purpose_categories?.name || (rp as any).purposeCategory?.name || ''}
                </span>
              ))}
            </div>
          )}

          {/* デート特化情報（プレミアム） or アップグレード誘導 */}
          {isPremium ? (
            <div className="flex items-center gap-4 text-xs text-gray-400 mt-auto pt-2 border-t border-[#2a2a2a]">
              {restaurant.side_by_side_seats !== undefined && (
                <div className="flex items-center gap-1.5">
                  <Heart className="w-3.5 h-3.5 text-[#c9787c]" />
                  <span>{restaurant.side_by_side_seats ? '横並び席あり' : '横並び席なし'}</span>
                </div>
              )}
              {restaurant.customer_segment && (
                <div className="flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-[#d4af37]" />
                  <span>{restaurant.customer_segment}</span>
                </div>
              )}
              {restaurant.hotel_distance_walk && (
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#d4af37]" />
                  <span>徒歩{restaurant.hotel_distance_walk}分</span>
                </div>
              )}
            </div>
          ) : (
            <div className="mt-auto pt-2">
              <div className="flex items-center justify-between bg-gradient-to-r from-[#d4af37]/10 to-transparent border border-[#d4af37]/20 rounded-lg px-3 py-2">
                <div className="flex items-center gap-2">
                  <Lock className="w-3.5 h-3.5 text-[#d4af37]" />
                  <span className="text-xs text-gray-300">
                    デート特化情報を見る
                  </span>
                </div>
                <Link
                  href="/subscription"
                  onClick={(e) => e.stopPropagation()}
                  className="flex items-center gap-1 text-xs font-bold text-[#d4af37] hover:text-[#e8c547] transition-colors"
                >
                  <Crown className="w-3.5 h-3.5" />
                  <span>PRO</span>
                  <ChevronRight className="w-3 h-3" />
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </Link>
  )
}
