'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useSession } from 'next-auth/react'
import Header from '@/components/Header'
import LoadingSpinner from '@/components/LoadingSpinner'
import ErrorMessage from '@/components/ErrorMessage'
import { Crown, TrendingUp, ArrowLeft, X } from 'lucide-react'

interface SavedRanking {
  id: string
  name: string
  ranking_type: string
  filter_value: string
  sort_order: string
  restaurant_ids: string[]
}

interface Restaurant {
  id: string
  name: string
  area: string
  price_range: string
  avgRating?: number
  _count: {
    reviews: number
    favorites: number
  }
}

export default function RankingComparePage() {
  const { data: session } = useSession()
  const [savedRankings, setSavedRankings] = useState<SavedRanking[]>([])
  const [selectedRankings, setSelectedRankings] = useState<string[]>([])
  const [restaurantsData, setRestaurantsData] = useState<Record<string, Restaurant[]>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isPremium, setIsPremium] = useState(false)

  useEffect(() => {
    checkPremiumStatus()
  }, [session])

  const checkPremiumStatus = async () => {
    try {
      const response = await fetch('/api/user/plan')
      if (response.ok) {
        const data = await response.json()
        setIsPremium(data.planType === 'PREMIUM_MONTHLY' || data.planType === 'PREMIUM_YEARLY')
      }
    } catch (error) {
      console.error('Error checking premium status:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (isPremium) {
      fetchSavedRankings()
    }
  }, [isPremium])

  const fetchSavedRankings = async () => {
    try {
      const response = await fetch('/api/rankings')
      if (response.ok) {
        const data = await response.json()
        setSavedRankings(data.savedRankings || [])
      }
    } catch (error) {
      console.error('Error fetching saved rankings:', error)
    }
  }

  const handleToggleRanking = (rankingId: string) => {
    if (selectedRankings.includes(rankingId)) {
      setSelectedRankings(selectedRankings.filter(id => id !== rankingId))
      // データも削除
      const newData = { ...restaurantsData }
      delete newData[rankingId]
      setRestaurantsData(newData)
    } else {
      if (selectedRankings.length >= 3) {
        alert('最大3つまで比較できます')
        return
      }
      setSelectedRankings([...selectedRankings, rankingId])
      fetchRankingData(rankingId)
    }
  }

  const fetchRankingData = async (rankingId: string) => {
    const ranking = savedRankings.find(r => r.id === rankingId)
    if (!ranking) return

    try {
      // 保存されたrestaurant_idsを使って店舗情報を取得
      const restaurantIds = ranking.restaurant_ids
      const restaurants: Restaurant[] = []

      for (const id of restaurantIds) {
        const response = await fetch(`/api/restaurants/${id}`)
        if (response.ok) {
          const data = await response.json()
          restaurants.push(data.restaurant)
        }
      }

      setRestaurantsData(prev => ({
        ...prev,
        [rankingId]: restaurants,
      }))
    } catch (error) {
      console.error('Error fetching ranking data:', error)
    }
  }

  if (!isPremium && !loading) {
    return (
      <div className="min-h-screen bg-black text-white">
        <Header />
        <main className="container mx-auto px-4 py-8">
          <div className="max-w-2xl mx-auto text-center">
            <Crown className="w-16 h-16 text-yellow-400 mx-auto mb-4" />
            <h1 className="text-2xl font-bold mb-4">ランキング比較機能</h1>
            <p className="text-gray-400 mb-6">
              この機能はプレミアムプラン限定です
            </p>
            <Link
              href="/subscription"
              className="inline-block bg-gradient-to-r from-yellow-600 to-orange-600 text-white px-6 py-3 rounded-lg font-semibold hover:from-yellow-700 hover:to-orange-700 transition"
            >
              プレミアムプランを確認する
            </Link>
          </div>
        </main>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-black text-white">
        <Header />
        <div className="container mx-auto px-4 py-20 flex items-center justify-center">
          <LoadingSpinner size="lg" />
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <Link
            href="/ranking"
            className="inline-flex items-center text-gray-400 hover:text-white transition-colors mb-4"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            ランキングに戻る
          </Link>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <TrendingUp className="w-8 h-8 text-[#c9a050]" />
            ランキング比較
          </h1>
          <p className="text-gray-400 mt-2">
            保存したランキングを最大3つまで並べて比較できます
          </p>
        </div>

        {error && (
          <ErrorMessage message={error} onRetry={() => setError(null)} />
        )}

        {savedRankings.length === 0 ? (
          <div className="bg-gray-900 rounded-lg p-8 text-center">
            <p className="text-gray-400 mb-4">保存されたランキングがありません</p>
            <Link
              href="/ranking"
              className="text-[#c9a050] hover:underline"
            >
              ランキングページで保存する
            </Link>
          </div>
        ) : (
          <>
            {/* ランキング選択 */}
            <div className="bg-gray-900 rounded-lg p-6 mb-8">
              <h2 className="text-lg font-semibold mb-4">比較するランキングを選択（最大3つ）</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {savedRankings.map((ranking) => {
                  const isSelected = selectedRankings.includes(ranking.id)
                  return (
                    <button
                      key={ranking.id}
                      onClick={() => handleToggleRanking(ranking.id)}
                      className={`p-4 rounded-lg border-2 text-left transition ${
                        isSelected
                          ? 'border-[#c9a050] bg-[#c9a050]/10'
                          : 'border-gray-800 bg-gray-800 hover:border-gray-700'
                      }`}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <h3 className="font-semibold text-white">{ranking.name}</h3>
                        {isSelected && (
                          <span className="bg-[#c9a050] text-white text-xs px-2 py-1 rounded">
                            選択中
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-400">
                        {ranking.ranking_type === 'purpose' && '用途別'}
                        {ranking.ranking_type === 'area' && 'エリア別'}
                        {ranking.ranking_type === 'price' && '価格帯別'}
                      </p>
                      <p className="text-xs text-gray-400">
                        {ranking.restaurant_ids.length}件
                      </p>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* 比較表示 */}
            {selectedRankings.length > 0 && (
              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                {selectedRankings.map((rankingId) => {
                  const ranking = savedRankings.find(r => r.id === rankingId)
                  const restaurants = restaurantsData[rankingId] || []

                  return (
                    <div key={rankingId} className="bg-gray-900 rounded-lg p-6">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-semibold">{ranking?.name}</h3>
                        <button
                          onClick={() => handleToggleRanking(rankingId)}
                          className="text-gray-400 hover:text-white"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      </div>
                      <div className="space-y-3">
                        {restaurants.length === 0 ? (
                          <div className="text-center py-4 text-gray-400">
                            <LoadingSpinner />
                          </div>
                        ) : (
                          restaurants.slice(0, 10).map((restaurant, index) => (
                            <Link
                              key={restaurant.id}
                              href={`/restaurants/${restaurant.id}`}
                              className="block bg-gray-800 rounded-lg p-3 hover:bg-gray-700 transition"
                            >
                              <div className="flex items-center gap-3">
                                <div className="text-lg font-bold text-gray-500 w-6">
                                  {index + 1}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="font-semibold text-white truncate">
                                    {restaurant.name}
                                  </div>
                                  <div className="text-xs text-gray-400">
                                    {restaurant.area}
                                  </div>
                                </div>
                              </div>
                            </Link>
                          ))
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  )
}
