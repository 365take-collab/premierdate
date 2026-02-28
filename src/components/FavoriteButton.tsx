'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Heart } from 'lucide-react'

interface FavoriteButtonProps {
  restaurantId: string
  className?: string
  size?: 'sm' | 'md' | 'lg'
}

export default function FavoriteButton({ restaurantId, className = '', size = 'md' }: FavoriteButtonProps) {
  const { data: session } = useSession()
  const router = useRouter()
  const [isFavorite, setIsFavorite] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [isChecking, setIsChecking] = useState(true)

  const sizeClasses = {
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-12 h-12',
  }

  const iconSizes = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6',
  }

  useEffect(() => {
    if (session && restaurantId) {
      checkFavoriteStatus()
    } else {
      setIsChecking(false)
    }
  }, [session, restaurantId])

  const checkFavoriteStatus = async () => {
    if (!session) {
      setIsChecking(false)
      return
    }

    try {
      const response = await fetch(`/api/favorites/check?restaurantId=${restaurantId}`)
      if (response.ok) {
        const data = await response.json()
        setIsFavorite(data.isFavorite || false)
      }
    } catch (error) {
      console.error('Error checking favorite status:', error)
    } finally {
      setIsChecking(false)
    }
  }

  const handleToggleFavorite = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()

    if (!session) {
      router.push('/login')
      return
    }

    setIsLoading(true)

    try {
      if (isFavorite) {
        const response = await fetch(`/api/favorites?restaurantId=${restaurantId}`, {
          method: 'DELETE',
        })

        if (response.ok) {
          setIsFavorite(false)
        } else {
          const data = await response.json()
          alert(data.error || 'お気に入りの削除に失敗しました')
        }
      } else {
        const response = await fetch('/api/favorites', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ restaurantId }),
        })

        if (response.ok) {
          setIsFavorite(true)
        } else {
          const data = await response.json()
          if (data.upgradeRequired) {
            if (confirm(`${data.error}\n\nプレミアムプランのページに移動しますか？`)) {
              window.location.href = '/subscription'
            }
          } else {
            alert(data.error || 'お気に入りの追加に失敗しました')
          }
        }
      }
    } catch (error) {
      console.error('Error toggling favorite:', error)
      alert('お気に入りの操作に失敗しました')
    } finally {
      setIsLoading(false)
    }
  }

  if (isChecking) {
    return (
      <button
        disabled
        className={`${sizeClasses[size]} flex items-center justify-center rounded-lg bg-[#1a1a1a] border border-[#2a2a2a] opacity-50 cursor-not-allowed ${className}`}
      >
        <Heart className={`${iconSizes[size]} text-gray-500`} />
      </button>
    )
  }

  return (
    <button
      onClick={handleToggleFavorite}
      disabled={isLoading}
      className={`${sizeClasses[size]} flex items-center justify-center rounded-lg transition-all ${
        isFavorite
          ? 'bg-[#c9787c]/20 border border-[#c9787c]/30 text-[#c9787c] hover:bg-[#c9787c]/30'
          : 'bg-[#1a1a1a] border border-[#2a2a2a] text-gray-400 hover:text-[#c9787c] hover:border-[#c9787c]/30'
      } ${isLoading ? 'opacity-50 cursor-not-allowed' : ''} ${className}`}
      title={isFavorite ? 'お気に入りから削除' : 'お気に入りに追加'}
    >
      <Heart 
        className={`${iconSizes[size]} transition-transform ${isFavorite ? 'scale-110' : ''}`}
        fill={isFavorite ? 'currentColor' : 'none'}
      />
    </button>
  )
}
