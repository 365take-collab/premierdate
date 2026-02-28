'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useSession } from 'next-auth/react'
import LoadingSpinner from '@/components/LoadingSpinner'
import SkeletonCard from '@/components/SkeletonCard'
import ErrorMessage from '@/components/ErrorMessage'
import Header from '@/components/Header'
import RestaurantCard from '@/components/RestaurantCard'
import { 
  Crown, 
  Star, 
  TrendingUp, 
  Save, 
  X, 
  Bell,
  Trophy,
  MapPin,
  Wallet,
  Sparkles,
  Lock,
  ChevronRight
} from 'lucide-react'

interface Restaurant {
  id: string
  name: string
  area: string
  price_range: string
  image_url?: string | null
  restaurant_purposes: Array<{
    purpose_categories: {
      name: string
    }
  }>
  avgRating?: number
  isPremiumUser?: boolean
  _count: {
    reviews: number
    favorites: number
  }
}

const PURPOSES = ['初デート', '誕生日', '記念日', 'カジュアルデート', '夜のデート']
const AREAS = ['渋谷', '新宿', '新大久保', '上野', '池袋', '表参道', '恵比寿', '六本木', '銀座', '東京駅周辺', '横浜']
const PRICE_RANGES = [
  { value: 'UNDER_3000', label: '3000円以下' },
  { value: 'BETWEEN_3000_5000', label: '3000-5000円' },
  { value: 'BETWEEN_5000_10000', label: '5000-10000円' },
  { value: 'OVER_10000', label: '10000円以上' },
]
const SORT_OPTIONS = [
  { value: 'rating', label: 'おすすめ順' },
  { value: 'reviews', label: 'レビュー数順' },
  { value: 'newest', label: '新着順' },
]

export default function RankingPage() {
  const { data: session } = useSession()
  const [restaurants, setRestaurants] = useState<Restaurant[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [rankingType, setRankingType] = useState<'purpose' | 'area' | 'price'>('purpose')
  const [selectedFilter, setSelectedFilter] = useState('カジュアルデート')
  const [sortOrder, setSortOrder] = useState('rating')
  const [isPremium, setIsPremium] = useState(false)
  const [showSaveModal, setShowSaveModal] = useState(false)
  const [saveName, setSaveName] = useState('')
  const [saving, setSaving] = useState(false)
  const [todayViewCount, setTodayViewCount] = useState(0)
  const maxFreeViews = 3

  useEffect(() => {
    const storedViewData = localStorage.getItem('ranking-view-data')
    let todayViews = 0
    if (storedViewData) {
      try {
        const viewData = JSON.parse(storedViewData)
        const today = new Date().toDateString()
        if (viewData.date === today) {
          todayViews = viewData.count || 0
        }
      } catch (e) {
        // 無視
      }
    }
    setTodayViewCount(todayViews)

    const initialize = async () => {
      setLoading(true)
      await checkPremiumStatus()
      await fetchRanking()
    }
    initialize()
  }, [session])

  useEffect(() => {
    if (!isPremium && restaurants.length > 0 && !loading) {
      const storedViewData = localStorage.getItem('ranking-view-data')
      const today = new Date().toDateString()
      let viewData = { date: today, count: 0 }
      
      if (storedViewData) {
        try {
          const parsed = JSON.parse(storedViewData)
          if (parsed.date === today) {
            viewData = parsed
          }
        } catch (e) {
          // 無視
        }
      }

      if (viewData.count < maxFreeViews && viewData.count === todayViewCount) {
        viewData.count += 1
        localStorage.setItem('ranking-view-data', JSON.stringify(viewData))
        setTodayViewCount(viewData.count)
      }
    }
  }, [restaurants.length, loading, isPremium, todayViewCount, maxFreeViews])

  useEffect(() => {
    if (rankingType && selectedFilter) {
      fetchRanking()
    }
  }, [rankingType, selectedFilter, sortOrder])

  const checkPremiumStatus = async () => {
    try {
      const response = await fetch('/api/user/plan')
      if (response.ok) {
        const data = await response.json()
        setIsPremium(data.planType === 'PREMIUM_MONTHLY' || data.planType === 'PREMIUM_YEARLY')
      } else {
        setIsPremium(false)
      }
    } catch (error) {
      console.error('Error checking premium status:', error)
      setIsPremium(false)
    }
  }

  const fetchRanking = async () => {
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams()
      if (rankingType === 'purpose') {
        params.append('purpose', selectedFilter)
      } else if (rankingType === 'area') {
        params.append('area', selectedFilter)
      } else if (rankingType === 'price') {
        params.append('priceRange', selectedFilter)
      }
      params.append('sort', sortOrder)
      params.append('limit', '20')

      const response = await fetch(`/api/restaurants?${params.toString()}`)
      
      if (!response.ok) {
        throw new Error('ランキングデータの取得に失敗しました')
      }
      
      const data = await response.json()
      setRestaurants(data.restaurants || [])
    } catch (error) {
      console.error('Error fetching ranking:', error)
      setError(error instanceof Error ? error.message : 'エラーが発生しました')
    } finally {
      setLoading(false)
    }
  }

  const handleRankingTypeChange = (type: 'purpose' | 'area' | 'price') => {
    setRankingType(type)
    if (type === 'purpose') {
      setSelectedFilter('カジュアルデート')
    } else if (type === 'area') {
      setSelectedFilter('渋谷')
    } else if (type === 'price') {
      setSelectedFilter('UNDER_3000')
    }
  }

  const getPriceRangeLabel = (priceRange: string) => {
    const range = PRICE_RANGES.find(r => r.value === priceRange)
    return range?.label || priceRange
  }

  const handleSaveRanking = async () => {
    if (!saveName.trim()) {
      alert('ランキング名を入力してください')
      return
    }

    setSaving(true)
    try {
      const restaurantIds = restaurants.map(r => r.id)
      const response = await fetch('/api/rankings/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: saveName.trim(),
          rankingType,
          filterValue: selectedFilter,
          sortOrder,
          restaurantIds,
        }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || '保存に失敗しました')
      }

      alert('ランキングを保存しました')
      setShowSaveModal(false)
      setSaveName('')
    } catch (error) {
      console.error('Error saving ranking:', error)
      alert(error instanceof Error ? error.message : '保存に失敗しました')
    } finally {
      setSaving(false)
    }
  }

  const getRankingTitle = () => {
    if (rankingType === 'purpose') {
      return `${selectedFilter}用ランキング`
    } else if (rankingType === 'price') {
      return `${getPriceRangeLabel(selectedFilter)}ランキング`
    } else {
      return `${selectedFilter}エリアランキング`
    }
  }

  const canViewToday = () => isPremium || todayViewCount < maxFreeViews
  const freeDisplayStart = 3
  const freeDisplayCount = 7

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      <Header />

      <main className="container mx-auto px-4 py-8">
        {/* ページヘッダー */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-[#d4af37]/10 flex items-center justify-center">
              <Trophy className="w-6 h-6 text-[#d4af37]" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold">ランキング</h1>
              <p className="text-gray-400 text-sm">デート向けのお店を厳選</p>
            </div>
          </div>
          
          {isPremium && restaurants.length > 0 && (
            <div className="flex items-center gap-2">
              <Link
                href="/ranking/compare"
                className="flex items-center gap-2 px-4 py-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg hover:bg-[#2a2a2a] transition text-sm"
              >
                <TrendingUp className="w-4 h-4 text-[#d4af37]" />
                比較
              </Link>
              <button
                onClick={() => setShowSaveModal(true)}
                className="flex items-center gap-2 btn-premium text-sm"
              >
                <Save className="w-4 h-4" />
                保存
              </button>
            </div>
          )}
        </div>

        {/* ランキングタイプ選択 */}
        <div className="bg-[#111111] rounded-xl p-6 mb-8 border border-[#2a2a2a]">
          {/* タブ */}
          <div className="flex flex-wrap gap-2 mb-6">
            {[
              { type: 'purpose' as const, icon: <Sparkles className="w-4 h-4" />, label: '用途別' },
              { type: 'price' as const, icon: <Wallet className="w-4 h-4" />, label: '価格帯別' },
              { type: 'area' as const, icon: <MapPin className="w-4 h-4" />, label: 'エリア別' },
            ].map((tab) => (
              <button
                key={tab.type}
                onClick={() => handleRankingTypeChange(tab.type)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg transition font-medium ${
                  rankingType === tab.type
                    ? 'bg-[#d4af37] text-[#0a0a0a]'
                    : 'bg-[#1a1a1a] text-white border border-[#2a2a2a] hover:border-[#d4af37]/50'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>

          {/* フィルター */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">
                {rankingType === 'purpose' ? '用途' : rankingType === 'price' ? '価格帯' : 'エリア'}
              </label>
              <select
                value={selectedFilter}
                onChange={(e) => setSelectedFilter(e.target.value)}
                className="w-full bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg px-4 py-2.5 text-white focus:border-[#d4af37] focus:ring-1 focus:ring-[#d4af37] transition"
              >
                {rankingType === 'purpose' && PURPOSES.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
                {rankingType === 'price' && PRICE_RANGES.map((range) => (
                  <option key={range.value} value={range.value}>{range.label}</option>
                ))}
                {rankingType === 'area' && AREAS.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">並び順</label>
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="w-full bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg px-4 py-2.5 text-white focus:border-[#d4af37] focus:ring-1 focus:ring-[#d4af37] transition"
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* 無料ユーザー向けプレミアム誘導 */}
        {!isPremium && restaurants.length > 0 && (
          <div className="bg-gradient-to-r from-[#d4af37]/20 via-[#1a1a1a] to-[#d4af37]/20 rounded-xl p-6 mb-8 border border-[#d4af37]/30">
            <div className="flex flex-col md:flex-row items-start md:items-center gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <Crown className="w-5 h-5 text-[#d4af37]" />
                  <h3 className="font-bold text-white">トップ3はプレミアム限定</h3>
                </div>
                <p className="text-gray-400 text-sm">
                  現在{freeDisplayStart + 1}〜{freeDisplayStart + freeDisplayCount}位を表示中。
                  プレミアムでトップ3を含む全{restaurants.length}件を閲覧可能。
                </p>
                {!canViewToday() && (
                  <p className="text-[#c9787c] text-sm mt-2">
                    今日の無料閲覧回数の上限に達しました（{maxFreeViews}回/日）
                  </p>
                )}
              </div>
              <Link
                href="/subscription"
                className="flex items-center gap-2 btn-premium whitespace-nowrap"
              >
                <Crown className="w-4 h-4" />
                7日間無料で試す
              </Link>
            </div>
          </div>
        )}

        {/* ランキング結果 */}
        {error ? (
          <ErrorMessage message={error} onRetry={fetchRanking} />
        ) : loading ? (
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="bg-[#1a1a1a] rounded-xl overflow-hidden border border-[#2a2a2a]">
                <SkeletonCard />
              </div>
            ))}
          </div>
        ) : restaurants.length === 0 ? (
          <div className="text-center py-16 bg-[#1a1a1a] rounded-xl border border-[#2a2a2a]">
            <Trophy className="w-12 h-12 text-gray-600 mx-auto mb-4" />
            <p className="text-gray-400 mb-2">該当する店舗が見つかりませんでした</p>
            <p className="text-gray-500 text-sm">別の条件で検索してお試しください</p>
          </div>
        ) : !canViewToday() ? (
          <div className="text-center py-16 bg-[#1a1a1a] rounded-xl border border-[#2a2a2a]">
            <Lock className="w-12 h-12 text-[#c9787c] mx-auto mb-4" />
            <h3 className="text-xl font-bold mb-2">今日の無料閲覧回数の上限に達しました</h3>
            <p className="text-gray-400 mb-6">プレミアムで無制限に閲覧できます</p>
            <Link href="/subscription" className="btn-premium">
              <Crown className="w-4 h-4 mr-2" />
              今すぐプレミアムを始める
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {/* トップ3プレースホルダー（無料ユーザー） */}
            {!isPremium && (
              <>
                {[1, 2, 3].map((rank) => (
                  <div
                    key={rank}
                    className={`relative bg-gradient-to-br ${
                      rank === 1 ? 'from-[#d4af37]/20 to-[#1a1a1a]' :
                      rank === 2 ? 'from-gray-500/20 to-[#1a1a1a]' :
                      'from-[#cd7f32]/20 to-[#1a1a1a]'
                    } rounded-xl p-8 border-2 border-dashed ${
                      rank === 1 ? 'border-[#d4af37]/50' :
                      rank === 2 ? 'border-gray-500/50' :
                      'border-[#cd7f32]/50'
                    } text-center group hover:border-opacity-100 transition-all`}
                  >
                    <div className={`text-5xl mb-3 ${rank === 1 ? 'text-[#d4af37]' : rank === 2 ? 'text-gray-400' : 'text-[#cd7f32]'}`}>
                      {rank === 1 ? '🥇' : rank === 2 ? '🥈' : '🥉'}
                    </div>
                    <div className="text-2xl font-bold mb-2">{rank}位</div>
                    <p className="text-gray-500 text-sm mb-4">プレミアム限定</p>
                    <Link
                      href="/subscription"
                      className="inline-flex items-center gap-2 px-4 py-2 bg-[#2a2a2a] rounded-lg text-sm text-gray-300 hover:text-white opacity-0 group-hover:opacity-100 transition-all"
                    >
                      <Crown className="w-4 h-4 text-[#d4af37]" />
                      {rank}位を見る
                      <ChevronRight className="w-4 h-4" />
                    </Link>
                  </div>
                ))}

                {/* トップ3一括誘導 */}
                <div className="bg-gradient-to-r from-[#d4af37]/10 to-[#c9787c]/10 rounded-xl p-6 border border-[#d4af37]/30 text-center">
                  <div className="flex items-center justify-center gap-2 mb-3">
                    <span className="text-2xl">🥇🥈🥉</span>
                    <h3 className="font-bold text-lg">トップ3を今すぐ見る</h3>
                  </div>
                  <p className="text-gray-400 text-sm mb-4">
                    7日間無料でプレミアム機能をお試しください
                  </p>
                  <Link href="/subscription" className="inline-flex items-center gap-2 btn-premium">
                    <Crown className="w-4 h-4" />
                    無料トライアルを始める
                  </Link>
                </div>
              </>
            )}

            {/* ランキングリスト */}
            {(isPremium 
              ? restaurants 
              : restaurants.slice(freeDisplayStart, freeDisplayStart + freeDisplayCount)
            ).map((restaurant, index) => {
              const actualRank = isPremium ? index + 1 : freeDisplayStart + index + 1
              return (
                <RestaurantCard
                  key={restaurant.id}
                  restaurant={{
                    ...restaurant,
                    image_url: restaurant.image_url || null,
                    isPremiumUser: isPremium,
                  }}
                  rank={actualRank}
                  getPriceRangeLabel={getPriceRangeLabel}
                />
              )
            })}

            {/* 下部プレミアム誘導（無料ユーザー） */}
            {!isPremium && restaurants.length > freeDisplayCount + freeDisplayStart && (
              <div className="bg-gradient-to-br from-[#1a1a1a] to-[#111111] rounded-xl p-8 border border-[#2a2a2a] text-center">
                <Sparkles className="w-10 h-10 text-[#d4af37] mx-auto mb-4" />
                <h3 className="text-xl font-bold mb-2">
                  あと{restaurants.length - freeDisplayStart - freeDisplayCount}件のお店
                </h3>
                <p className="text-gray-400 mb-6">
                  プレミアムでトップ3を含む全{restaurants.length}件を閲覧可能
                </p>
                <Link href="/subscription" className="inline-flex items-center gap-2 btn-premium px-8 py-3 text-lg">
                  <Crown className="w-5 h-5" />
                  7日間無料で試す
                </Link>
              </div>
            )}
          </div>
        )}

        {/* 保存モーダル */}
        {showSaveModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
            <div className="bg-[#111111] rounded-2xl border border-[#2a2a2a] max-w-md w-full mx-4 p-6 animate-fade-in">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold">ランキングを保存</h2>
                <button
                  onClick={() => { setShowSaveModal(false); setSaveName('') }}
                  className="p-2 hover:bg-[#2a2a2a] rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-400 mb-2">ランキング名</label>
                <input
                  type="text"
                  value={saveName}
                  onChange={(e) => setSaveName(e.target.value)}
                  placeholder={getRankingTitle()}
                  className="w-full bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg px-4 py-2.5 text-white focus:border-[#d4af37] focus:ring-1 focus:ring-[#d4af37] transition"
                  onKeyPress={(e) => { if (e.key === 'Enter') handleSaveRanking() }}
                />
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => { setShowSaveModal(false); setSaveName('') }}
                  className="flex-1 px-4 py-2.5 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg hover:bg-[#2a2a2a] transition"
                >
                  キャンセル
                </button>
                <button
                  onClick={handleSaveRanking}
                  disabled={saving || !saveName.trim()}
                  className="flex-1 btn-premium disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saving ? '保存中...' : '保存する'}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
