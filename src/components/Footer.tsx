import Link from 'next/link'
import { Sparkles } from 'lucide-react'

export default function Footer() {
  return (
    <footer className="border-t border-[#2a2a2a] mt-20 bg-[#0a0a0a]">
      <div className="container mx-auto px-4 py-12">
        <div className="flex flex-col md:flex-row justify-between items-center gap-6">
          {/* ロゴ・コピーライト */}
          <div className="flex items-center gap-3">
            <Sparkles className="w-5 h-5 text-[#d4af37]" />
            <span 
              className="text-lg font-bold"
              style={{ 
                background: 'linear-gradient(135deg, #d4af37, #f0d87e)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text'
              }}
            >
              Premier Date
            </span>
            <span className="text-gray-500 text-sm ml-2">© 2025</span>
          </div>

          {/* リンク */}
          <nav className="flex flex-wrap justify-center gap-6">
            <Link
              href="/terms"
              className="text-gray-500 hover:text-[#d4af37] transition-colors text-sm"
            >
              利用規約
            </Link>
            <Link
              href="/privacy"
              className="text-gray-500 hover:text-[#d4af37] transition-colors text-sm"
            >
              プライバシーポリシー
            </Link>
            <Link
              href="/legal"
              className="text-gray-500 hover:text-[#d4af37] transition-colors text-sm"
            >
              特定商取引法に基づく表示
            </Link>
            <Link
              href="/about"
              className="text-gray-500 hover:text-[#d4af37] transition-colors text-sm"
            >
              運営者情報
            </Link>
            <Link
              href="/help"
              className="text-gray-500 hover:text-[#d4af37] transition-colors text-sm"
            >
              使い方
            </Link>
          </nav>
        </div>

        {/* タグライン */}
        <div className="mt-8 pt-6 border-t border-[#1a1a1a] text-center">
          <p className="text-gray-600 text-sm">
            デートで失敗しない、最適なお店を見つける唯一のグルメ検索サービス
          </p>
        </div>
      </div>
    </footer>
  )
}
