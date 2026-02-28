'use client'

import { useState, useEffect, Suspense } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import Header from '@/components/Header'
import SearchBar from '@/components/SearchBar'
import FilterSidebar from '@/components/FilterSidebar'
import SortSelector, { SortOption } from '@/components/SortSelector'
import RestaurantCard from '@/components/RestaurantCard'
import LoadingSpinner from '@/components/LoadingSpinner'
import SkeletonCard from '@/components/SkeletonCard'
import ErrorMessage from '@/components/ErrorMessage'
import QuickRegisterForm from '@/components/QuickRegisterForm'
import { useSession } from 'next-auth/react'
import { 
  Search, 
  SlidersHorizontal, 
  Crown, 
  Sparkles,
  ChevronLeft,
  ChevronRight,
  X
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
  restaurant_purposes: Array<{
    purpose_categories: {
      name: string
    }
  }>
  _count: {
    reviews: number
    favorites: number
  }
  avgRating?: number
}

const PRICE_RANGES = [
  { value: 'UNDER_3000', label: '3000円以下' },
  { value: 'BETWEEN_3000_5000', label: '3000-5000円' },
  { value: 'BETWEEN_5000_10000', label: '5000-10000円' },
  { value: 'OVER_10000', label: '10000円以上' },
]

function SearchPageContent() {
  const searchParams = useSearchParams()
  const { data: session } = useSession()
  const [restaurants, setRestaurants] = useState<Restaurant[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [total, setTotal] = useState(0)
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 20
  const [filters, setFilters] = useState({
    area: '',
    priceRange: '',
    purpose: '',
    sideBySideSeats: false,
  })
  const [sortBy, setSortBy] = useState<SortOption>('default')
  const [showMobileFilter, setShowMobileFilter] = useState(false)

  useEffect(() => {
    setCurrentPage(1)
  }, [filters, sortBy, searchParams])

  useEffect(() => {
    fetchRestaurants()
  }, [filters, sortBy, searchParams, currentPage])

  const fetchRestaurants = async () => {
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams()
      const q = searchParams.get('q')
      if (q) params.append('q', q)
      if (filters.area) params.append('area', filters.area)
      if (filters.priceRange) params.append('priceRange', filters.priceRange)
      if (filters.purpose) params.append('purpose', filters.purpose)
      if (sortBy !== 'default') params.append('sort', sortBy)
      params.append('limit', itemsPerPage.toString())
      params.append('offset', ((currentPage - 1) * itemsPerPage).toString())

      const response = await fetch(`/api/restaurants?${params.toString()}`)

      if (!response.ok) {
        throw new Error('店舗データの取得に失敗しました')
      }

      const data = await response.json()
      setRestaurants(data.restaurants || [])
      setTotal(data.total || 0)
    } catch (error) {
      console.error('Error fetching restaurants:', error)
      setError(error instanceof Error ? error.message : 'エラーが発生しました')
    } finally {
      setLoading(false)
    }
  }

  const getPriceRangeLabel = (priceRange: string) => {
    const found = PRICE_RANGES.find((p) => p.value === priceRange)
    return found?.label || priceRange
  }

  const totalPages = Math.ceil(total / itemsPerPage)

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      <Header />

      {/* 検索バーセクション */}
      <div className="border-b border-[#2a2a2a] bg-[#111111]">
        <div className="container mx-auto px-4 py-6">
          <div className="max-w-3xl mx-auto">
            <SearchBar />
          </div>
          
          {/* 未ログインユーザー向け登録誘導 */}
          {!session && (
            <div className="mt-6 max-w-3xl mx-auto">
              <div className="bg-gradient-to-r from-[#d4af37]/10 via-[#1a1a1a] to-[#d4af37]/10 backdrop-blur-sm rounded-xl p-5 border border-[#d4af37]/20">
                <div className="flex items-start gap-4">
                  <div className="hidden sm:flex w-10 h-10 rounded-full bg-[#d4af37]/20 items-center justify-center flex-shrink-0">
                    <Crown className="w-5 h-5 text-[#d4af37]" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-white font-medium mb-3">
                      プレミアム機能（ランキング・レビュー・デート特化情報）を使うには登録が必要です
                    </p>
                    <QuickRegisterForm />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <main className="container mx-auto px-4 py-6">
        <div className="flex gap-6">
          {/* 左サイドバー: フィルター（デスクトップ） */}
          <aside className="hidden lg:block w-64 flex-shrink-0">
            <div className="sticky top-24">
              <div className="flex items-center gap-2 mb-4">
                <SlidersHorizontal className="w-4 h-4 text-[#d4af37]" />
                <span className="font-medium">絞り込み</span>
              </div>
              <FilterSidebar filters={filters} onFilterChange={setFilters} />
            </div>
          </aside>

          {/* メインコンテンツ */}
          <div className="flex-1 min-w-0">
            {/* ヘッダー：件数・ソート・モバイルフィルター */}
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b border-[#2a2a2a]">
              <div className="flex items-center gap-3">
                {/* モバイルフィルターボタン */}
                <button
                  onClick={() => setShowMobileFilter(true)}
                  className="lg:hidden flex items-center gap-2 px-4 py-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg text-sm hover:border-[#d4af37]/50 transition-colors"
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  <span>絞り込み</span>
                </button>

                {/* 件数表示 */}
                <div className="text-gray-400 text-sm">
                  {loading ? (
                    <span className="animate-pulse">検索中...</span>
                  ) : (
                    <>
                      <span className="text-white font-bold">{total}</span>
                      <span className="ml-1">件の店舗</span>
                      {total > itemsPerPage && (
                        <span className="text-gray-500 ml-2">
                          ({(currentPage - 1) * itemsPerPage + 1}-{Math.min(currentPage * itemsPerPage, total)}件表示)
                        </span>
                      )}
                    </>
                  )}
                </div>
              </div>

              <SortSelector value={sortBy} onChange={setSortBy} />
            </div>

            {/* 検索結果 */}
            {error ? (
              <ErrorMessage message={error} onRetry={fetchRestaurants} />
            ) : loading ? (
              <div className="space-y-4">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="bg-[#1a1a1a] rounded-xl overflow-hidden border border-[#2a2a2a]">
                    <SkeletonCard />
                  </div>
                ))}
              </div>
            ) : restaurants.length === 0 ? (
              <div className="bg-[#1a1a1a] rounded-xl p-12 text-center border border-[#2a2a2a]">
                <Search className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                <p className="text-white text-lg font-medium mb-2">
                  条件に一致する店舗が見つかりませんでした
                </p>
                <p className="text-gray-500 text-sm mb-6">
                  検索条件を変更してお試しください
                </p>
                <button
                  onClick={() => setFilters({ area: '', priceRange: '', purpose: '', sideBySideSeats: false })}
                  className="px-6 py-2 bg-[#2a2a2a] hover:bg-[#333333] rounded-lg text-sm transition-colors"
                >
                  フィルターをリセット
                </button>
              </div>
            ) : (
              <>
                <div className="space-y-4">
                  {restaurants.map((restaurant) => (
                    <RestaurantCard
                      key={restaurant.id}
                      restaurant={restaurant}
                      getPriceRangeLabel={getPriceRangeLabel}
                    />
                  ))}
                </div>

                {/* ページネーション */}
                {totalPages > 1 && (
                  <div className="mt-8 flex items-center justify-center gap-2">
                    <button
                      onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                      disabled={currentPage === 1 || loading}
                      className="p-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg text-white hover:bg-[#2a2a2a] disabled:opacity-50 disabled:cursor-not-allowed transition"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>

                    <div className="flex items-center gap-1">
                      {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                        let pageNum: number
                        if (totalPages <= 5) {
                          pageNum = i + 1
                        } else if (currentPage <= 3) {
                          pageNum = i + 1
                        } else if (currentPage >= totalPages - 2) {
                          pageNum = totalPages - 4 + i
                        } else {
                          pageNum = currentPage - 2 + i
                        }
                        
                        return (
                          <button
                            key={pageNum}
                            onClick={() => setCurrentPage(pageNum)}
                            disabled={loading}
                            className={`min-w-[40px] h-10 rounded-lg transition font-medium ${
                              currentPage === pageNum
                                ? 'bg-[#d4af37] text-[#0a0a0a]'
                                : 'bg-[#1a1a1a] border border-[#2a2a2a] text-white hover:bg-[#2a2a2a]'
                            } disabled:opacity-50 disabled:cursor-not-allowed`}
                          >
                            {pageNum}
                          </button>
                        )
                      })}
                    </div>

                    <button
                      onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                      disabled={currentPage >= totalPages || loading}
                      className="p-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg text-white hover:bg-[#2a2a2a] disabled:opacity-50 disabled:cursor-not-allowed transition"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>
                )}

                {/* プレミアム誘導（検索結果下部） */}
                {!session && restaurants.length > 0 && (
                  <div className="mt-8 bg-gradient-to-br from-[#1a1a1a] to-[#111111] rounded-xl p-6 border border-[#2a2a2a] text-center">
                    <Sparkles className="w-8 h-8 text-[#d4af37] mx-auto mb-3" />
                    <h3 className="text-lg font-bold mb-2">もっと詳しい情報を見る</h3>
                    <p className="text-gray-400 text-sm mb-4">
                      プレミアムプランで横並び席・客層・ホテル距離などのデート特化情報を確認できます
                    </p>
                    <Link
                      href="/subscription"
                      className="inline-flex items-center gap-2 btn-premium"
                    >
                      <Crown className="w-4 h-4" />
                      7日間無料で試す
                    </Link>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </main>

      {/* モバイルフィルターモーダル */}
      {showMobileFilter && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div 
            className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            onClick={() => setShowMobileFilter(false)}
          />
          <div className="absolute right-0 top-0 bottom-0 w-full max-w-sm bg-[#111111] border-l border-[#2a2a2a] overflow-y-auto animate-fade-in">
            <div className="sticky top-0 bg-[#111111] border-b border-[#2a2a2a] p-4 flex items-center justify-between">
              <h2 className="font-bold text-lg">絞り込み</h2>
              <button
                onClick={() => setShowMobileFilter(false)}
                className="p-2 hover:bg-[#2a2a2a] rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4">
              <FilterSidebar filters={filters} onFilterChange={setFilters} />
            </div>
            <div className="sticky bottom-0 bg-[#111111] border-t border-[#2a2a2a] p-4">
              <button
                onClick={() => setShowMobileFilter(false)}
                className="w-full btn-premium py-3"
              >
                検索結果を見る ({total}件)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default function SearchPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#0a0a0a] text-white">
        <Header />
        <main className="container mx-auto px-4 py-20">
          <div className="text-center">
            <LoadingSpinner size="lg" />
            <p className="mt-4 text-gray-400">読み込み中...</p>
          </div>
        </main>
      </div>
    }>
      <SearchPageContent />
    </Suspense>
  )
}
