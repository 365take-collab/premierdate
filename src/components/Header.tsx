'use client'

import Link from 'next/link'
import { useSession, signOut } from 'next-auth/react'
import { useState } from 'react'
import { 
  Search, 
  Crown, 
  Heart, 
  TrendingUp, 
  LogOut, 
  Menu, 
  X,
  HelpCircle,
  Sparkles
} from 'lucide-react'

export default function Header() {
  const { data: session, status } = useSession()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  return (
    <header className="sticky top-0 z-50 backdrop-blur-xl bg-[#0a0a0a]/90 border-b border-[#2a2a2a]">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16 md:h-18">
          {/* ロゴ */}
          <Link 
            href="/" 
            className="flex items-center gap-2 group"
          >
            <div className="relative">
              <Sparkles className="w-6 h-6 text-[#d4af37] group-hover:scale-110 transition-transform" />
              <div className="absolute inset-0 bg-[#d4af37] blur-lg opacity-30 group-hover:opacity-50 transition-opacity" />
            </div>
            <span 
              className="text-xl md:text-2xl font-bold tracking-tight"
              style={{ 
                background: 'linear-gradient(135deg, #d4af37, #f0d87e, #d4af37)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text'
              }}
            >
              Premier Date
            </span>
          </Link>

          {/* デスクトップナビ */}
          <nav className="hidden md:flex items-center gap-1">
            <Link
              href="/search"
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-gray-400 hover:text-white hover:bg-[#1a1a1a] transition-all text-sm font-medium"
            >
              <Search className="w-4 h-4" />
              <span>お店を探す</span>
            </Link>
            
            <Link
              href="/ranking"
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-gray-400 hover:text-white hover:bg-[#1a1a1a] transition-all text-sm font-medium relative"
            >
              <TrendingUp className="w-4 h-4" />
              <span>ランキング</span>
              <span className="absolute -top-1 -right-1 px-1.5 py-0.5 text-[10px] font-bold bg-gradient-to-r from-[#c9787c] to-[#e8a5a8] text-white rounded-full">
                PRO
              </span>
            </Link>

            {status === 'loading' ? (
              <div className="w-24 h-8 bg-[#1a1a1a] rounded-lg animate-pulse" />
            ) : session ? (
              <>
                <Link
                  href="/favorites"
                  className="flex items-center gap-2 px-4 py-2 rounded-lg text-gray-400 hover:text-white hover:bg-[#1a1a1a] transition-all text-sm font-medium"
                >
                  <Heart className="w-4 h-4" />
                  <span>お気に入り</span>
                </Link>

                <Link
                  href="/help"
                  className="flex items-center gap-2 px-3 py-2 rounded-lg text-gray-400 hover:text-white hover:bg-[#1a1a1a] transition-all"
                  title="使い方"
                >
                  <HelpCircle className="w-4 h-4" />
                </Link>

                <div className="w-px h-6 bg-[#2a2a2a] mx-2" />

                <Link
                  href="/subscription"
                  className="btn-premium flex items-center gap-2 text-sm"
                >
                  <Crown className="w-4 h-4" />
                  <span>プレミアム</span>
                </Link>

                <div className="flex items-center gap-3 ml-3 pl-3 border-l border-[#2a2a2a]">
                  <span className="text-xs text-gray-400 max-w-[120px] truncate">
                    {session.user?.name || session.user?.email}
                  </span>
                  <button
                    onClick={() => signOut({ callbackUrl: '/' })}
                    className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-[#1a1a1a] transition-all"
                    title="ログアウト"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              </>
            ) : (
              <>
                <Link
                  href="/help"
                  className="flex items-center gap-2 px-3 py-2 rounded-lg text-gray-400 hover:text-white hover:bg-[#1a1a1a] transition-all"
                  title="使い方"
                >
                  <HelpCircle className="w-4 h-4" />
                </Link>

                <div className="w-px h-6 bg-[#2a2a2a] mx-2" />

                <Link
                  href="/login"
                  className="px-4 py-2 rounded-lg text-gray-400 hover:text-white transition-all text-sm font-medium"
                >
                  ログイン
                </Link>
                <Link
                  href="/subscription"
                  className="btn-premium flex items-center gap-2 text-sm"
                >
                  <Crown className="w-4 h-4" />
                  <span>無料で始める</span>
                </Link>
              </>
            )}
          </nav>

          {/* モバイルメニューボタン */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-lg text-gray-400 hover:text-white hover:bg-[#1a1a1a] transition-all"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* モバイルメニュー */}
        {mobileMenuOpen && (
          <div className="md:hidden absolute left-0 right-0 top-full bg-[#0a0a0a] border-b border-[#2a2a2a] animate-fade-in">
            <nav className="container mx-auto px-4 py-4 flex flex-col gap-2">
              <Link
                href="/search"
                className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-300 hover:text-white hover:bg-[#1a1a1a] transition-all"
                onClick={() => setMobileMenuOpen(false)}
              >
                <Search className="w-5 h-5 text-[#d4af37]" />
                <span>お店を探す</span>
              </Link>
              
              <Link
                href="/ranking"
                className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-300 hover:text-white hover:bg-[#1a1a1a] transition-all"
                onClick={() => setMobileMenuOpen(false)}
              >
                <TrendingUp className="w-5 h-5 text-[#d4af37]" />
                <span>ランキング</span>
                <span className="ml-auto px-2 py-0.5 text-[10px] font-bold bg-gradient-to-r from-[#c9787c] to-[#e8a5a8] text-white rounded-full">
                  PRO
                </span>
              </Link>

              {session && (
                <Link
                  href="/favorites"
                  className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-300 hover:text-white hover:bg-[#1a1a1a] transition-all"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <Heart className="w-5 h-5 text-[#d4af37]" />
                  <span>お気に入り</span>
                </Link>
              )}

              <Link
                href="/help"
                className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-300 hover:text-white hover:bg-[#1a1a1a] transition-all"
                onClick={() => setMobileMenuOpen(false)}
              >
                <HelpCircle className="w-5 h-5 text-[#d4af37]" />
                <span>使い方</span>
              </Link>

              <div className="h-px bg-[#2a2a2a] my-2" />

              {session ? (
                <>
                  <Link
                    href="/subscription"
                    className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-gradient-to-r from-[#d4af37] to-[#e8c547] text-[#0a0a0a] font-bold"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <Crown className="w-5 h-5" />
                    <span>プレミアムプラン</span>
                  </Link>
                  <div className="flex items-center justify-between px-4 py-3">
                    <span className="text-sm text-gray-400">
                      {session.user?.name || session.user?.email}
                    </span>
                    <button
                      onClick={() => {
                        setMobileMenuOpen(false)
                        signOut({ callbackUrl: '/' })
                      }}
                      className="text-sm text-gray-400 hover:text-white"
                    >
                      ログアウト
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="flex items-center justify-center px-4 py-3 rounded-lg text-gray-300 hover:text-white border border-[#2a2a2a] transition-all"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    ログイン
                  </Link>
                  <Link
                    href="/subscription"
                    className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-gradient-to-r from-[#d4af37] to-[#e8c547] text-[#0a0a0a] font-bold"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <Crown className="w-5 h-5" />
                    <span>7日間無料で始める</span>
                  </Link>
                </>
              )}
            </nav>
          </div>
        )}
      </div>
    </header>
  )
}
