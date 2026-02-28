import Link from 'next/link'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import SearchBar from '@/components/SearchBar'
import QuickRegisterForm from '@/components/QuickRegisterForm'
import OnboardingModal from '@/components/OnboardingModal'
import { 
  Sparkles, 
  Clock, 
  Users, 
  MapPin, 
  Heart, 
  Star,
  CheckCircle2,
  ArrowRight,
  Crown
} from 'lucide-react'

export default function Home() {
  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      <Header />
      <OnboardingModal />

      <main>
        {/* ヒーローセクション - USPを強調 */}
        <section className="hero-bg relative overflow-hidden">
          {/* 背景装飾 */}
          <div className="absolute inset-0 bg-grid-pattern opacity-30" />
          <div className="absolute top-20 left-1/4 w-96 h-96 bg-[#d4af37]/10 rounded-full blur-3xl" />
          <div className="absolute bottom-20 right-1/4 w-64 h-64 bg-[#c9787c]/10 rounded-full blur-3xl" />
          
          <div className="container mx-auto px-4 py-20 md:py-32 relative z-10">
            <div className="max-w-4xl mx-auto text-center">
              {/* バッジ */}
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#1a1a1a] border border-[#2a2a2a] mb-8 animate-fade-in">
                <Sparkles className="w-4 h-4 text-[#d4af37]" />
                <span className="text-sm text-gray-300">デート特化型グルメ検索サービス</span>
              </div>

              {/* メインヘッドライン */}
              <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold mb-6 leading-tight tracking-tight animate-fade-in" style={{ animationDelay: '0.1s' }}>
                <span className="block">デートで</span>
                <span 
                  className="block"
                  style={{ 
                    background: 'linear-gradient(135deg, #d4af37, #f0d87e, #d4af37)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}
                >
                  失敗しない
                </span>
                <span className="block text-3xl md:text-4xl lg:text-5xl mt-2 text-gray-300 font-medium">お店選び</span>
              </h1>

              {/* サブヘッドライン */}
              <p className="text-lg md:text-xl text-gray-400 mb-10 max-w-2xl mx-auto leading-relaxed animate-fade-in" style={{ animationDelay: '0.2s' }}>
                用途別検索で<span className="text-[#d4af37] font-semibold">5分</span>で最適なお店が見つかる。
                <br className="hidden md:block" />
                横並び席・客層・帰宅時間まで、デートに必要な情報がすべて揃う。
              </p>

              {/* CTA */}
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12 animate-fade-in" style={{ animationDelay: '0.3s' }}>
                <Link
                  href="/search"
                  className="group btn-premium px-8 py-4 text-lg flex items-center gap-2"
                >
                  今すぐ無料で検索
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </Link>
                <Link
                  href="/subscription"
                  className="flex items-center gap-2 px-8 py-4 rounded-lg border border-[#2a2a2a] hover:border-[#d4af37] hover:bg-[#1a1a1a] transition-all text-gray-300 hover:text-white"
                >
                  <Crown className="w-5 h-5 text-[#d4af37]" />
                  7日間無料トライアル
                </Link>
              </div>

              {/* 社会的証明 */}
              <div className="flex flex-wrap items-center justify-center gap-6 md:gap-12 text-sm text-gray-400 animate-fade-in" style={{ animationDelay: '0.4s' }}>
                <div className="text-center">
                  <div className="text-[#d4af37] text-3xl font-bold mb-1">1,000+</div>
                  <div className="text-gray-500">厳選店舗</div>
                </div>
                <div className="w-px h-10 bg-[#2a2a2a] hidden md:block" />
                <div className="text-center">
                  <div className="text-[#d4af37] text-3xl font-bold mb-1">5,000+</div>
                  <div className="text-gray-500">デート特化レビュー</div>
                </div>
                <div className="w-px h-10 bg-[#2a2a2a] hidden md:block" />
                <div className="text-center">
                  <div className="text-[#d4af37] text-3xl font-bold mb-1">95%</div>
                  <div className="text-gray-500">検索精度</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 登録・検索セクション */}
        <section className="border-y border-[#2a2a2a] py-16 bg-[#111111]">
          <div className="container mx-auto px-4">
            <div className="max-w-4xl mx-auto">
              {/* 登録フォーム */}
              <div className="bg-gradient-to-br from-[#1a1a1a] to-[#111111] rounded-2xl p-8 border border-[#2a2a2a] mb-8">
                <div className="flex items-center justify-center gap-2 mb-4">
                  <Sparkles className="w-5 h-5 text-[#d4af37]" />
                  <h3 className="text-xl font-bold text-white">メールアドレスだけで無料登録</h3>
                </div>
                <p className="text-gray-400 text-center mb-6 text-sm">
                  パスワード不要。30秒で登録完了。
                </p>
                <QuickRegisterForm />
              </div>

              {/* 検索バー */}
              <div>
                <p className="text-center text-gray-400 text-sm mb-4">または今すぐ検索</p>
                <SearchBar />
              </div>
            </div>
          </div>
        </section>

        {/* 問題提起セクション - ブランドストーリーの「問題」 */}
        <section className="py-20 md:py-28 bg-[#0a0a0a]">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-bold mb-6">
                デートのお店選び、
                <br />
                <span className="text-[#c9787c]">こんな経験</span>ありませんか？
              </h2>
              <p className="text-gray-400">
                食べログやぐるなびでは見つからない、デートに本当に必要な情報
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
              {[
                {
                  emoji: '😰',
                  title: '準備に1時間以上かかる',
                  description: '仕事で疲れているのに、毎回複数サイトを行き来して情報を集める。結局「ここでいいか」と妥協してしまう。',
                },
                {
                  emoji: '😓',
                  title: '「またここ？」と思われる不安',
                  description: '新しいお店を開拓したいのに、安全策で同じお店を選んでしまう。マンネリ化が心配。',
                },
                {
                  emoji: '😟',
                  title: 'デート向きかどうか分からない',
                  description: '口コミは料理の味ばかり。横並び席があるか、客層はどうか、デート後の移動は便利か…知りたい情報がない。',
                },
              ].map((item, index) => (
                <div
                  key={index}
                  className="bg-[#1a1a1a] p-8 rounded-2xl border border-[#2a2a2a] card-hover"
                  style={{ animationDelay: `${index * 0.1}s` }}
                >
                  <div className="text-4xl mb-4">{item.emoji}</div>
                  <h3 className="text-lg font-bold mb-3 text-white">{item.title}</h3>
                  <p className="text-gray-400 text-sm leading-relaxed">{item.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 解決策セクション - ブランドストーリーの「転換・解決」 */}
        <section className="py-20 md:py-28 bg-[#111111] border-y border-[#2a2a2a]">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto text-center mb-16">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#d4af37]/10 border border-[#d4af37]/30 mb-6">
                <CheckCircle2 className="w-4 h-4 text-[#d4af37]" />
                <span className="text-sm text-[#d4af37] font-medium">Premier Dateが解決します</span>
              </div>
              <h2 className="text-3xl md:text-4xl font-bold mb-6">
                <span 
                  style={{ 
                    background: 'linear-gradient(135deg, #d4af37, #f0d87e)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}
                >
                  5分
                </span>
                で最適なお店が見つかる
              </h2>
              <p className="text-gray-400">
                デート特化の情報と用途別検索で、準備時間を劇的に短縮
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
              {[
                {
                  icon: <Clock className="w-6 h-6" />,
                  title: '用途別検索',
                  description: '「誕生日デート」「初デート」「カジュアルデート」など用途を選ぶだけ。最適なお店がすぐに見つかる。',
                  feature: '準備時間 1時間 → 5分',
                },
                {
                  icon: <Users className="w-6 h-6" />,
                  title: 'デート特化情報',
                  description: '横並び席の有無、客層、雰囲気、ホテルまでの距離など、デートに必要な情報をすべて表示。',
                  feature: '3項目のデート特化情報',
                },
                {
                  icon: <Star className="w-6 h-6" />,
                  title: 'デート特化レビュー',
                  description: '「料理の味」だけでなく「デートに適しているか」という観点でのレビューで、失敗しないお店選び。',
                  feature: '5,000件以上のレビュー',
                },
              ].map((item, index) => (
                <div
                  key={index}
                  className="relative bg-gradient-to-br from-[#1a1a1a] to-[#0f0f0f] p-8 rounded-2xl border border-[#2a2a2a] card-hover overflow-hidden"
                >
                  <div className="absolute top-0 right-0 w-32 h-32 bg-[#d4af37]/5 rounded-full -mr-16 -mt-16" />
                  <div className="relative z-10">
                    <div className="w-12 h-12 rounded-xl bg-[#d4af37]/10 flex items-center justify-center text-[#d4af37] mb-6">
                      {item.icon}
                    </div>
                    <h3 className="text-xl font-bold mb-3 text-white">{item.title}</h3>
                    <p className="text-gray-400 text-sm leading-relaxed mb-4">{item.description}</p>
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#d4af37]/10 text-[#d4af37] text-xs font-medium">
                      {item.feature}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* デート特化情報の具体例 */}
        <section className="py-20 md:py-28 bg-[#0a0a0a]">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-bold mb-6">
                他のグルメサイトには
                <span className="text-[#d4af37]">ない</span>情報
              </h2>
              <p className="text-gray-400">
                デートの成功に必要な情報を、一目で確認できます
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-5xl mx-auto">
              {[
                {
                  icon: <Heart className="w-6 h-6" />,
                  title: '横並び席',
                  description: '親密な雰囲気を作れる座席配置を確認',
                  value: 'あり / なし',
                },
                {
                  icon: <Users className="w-6 h-6" />,
                  title: '客層',
                  description: '周囲の雰囲気を事前にチェック',
                  value: 'カップル中心',
                },
                {
                  icon: <MapPin className="w-6 h-6" />,
                  title: 'ホテル距離',
                  description: 'デート後の移動のしやすさ',
                  value: '徒歩5分',
                },
                {
                  icon: <Star className="w-6 h-6" />,
                  title: 'デート適性',
                  description: '実際にデートで使った人の評価',
                  value: '4.8 / 5.0',
                },
              ].map((item, index) => (
                <div
                  key={index}
                  className="bg-[#1a1a1a] p-6 rounded-xl border border-[#2a2a2a] text-center card-hover"
                >
                  <div className="w-12 h-12 rounded-full bg-[#d4af37]/10 flex items-center justify-center text-[#d4af37] mx-auto mb-4">
                    {item.icon}
                  </div>
                  <h3 className="font-bold mb-2 text-white">{item.title}</h3>
                  <p className="text-gray-500 text-xs mb-3">{item.description}</p>
                  <div className="text-[#d4af37] font-semibold">{item.value}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* テスティモニアル */}
        <section className="py-20 md:py-28 bg-[#111111] border-y border-[#2a2a2a]">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-bold mb-6">
                ユーザーの声
              </h2>
            </div>

            <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
              {[
                {
                  quote: '準備時間が1時間から5分に短縮できました。仕事後でも余裕を持ってデートに臨めます。',
                  author: '24歳・会社員',
                  rating: 5,
                },
                {
                  quote: '横並び席の情報が本当に助かります。デートの雰囲気作りが全然違う。',
                  author: '28歳・エンジニア',
                  rating: 5,
                },
                {
                  quote: '「いつもいいお店選ぶね」と言われるようになりました。もうこれなしでは考えられない。',
                  author: '26歳・営業',
                  rating: 5,
                },
              ].map((item, index) => (
                <div
                  key={index}
                  className="bg-[#1a1a1a] p-8 rounded-2xl border border-[#2a2a2a] card-hover"
                >
                  <div className="flex gap-1 mb-4">
                    {[...Array(item.rating)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-[#d4af37] text-[#d4af37]" />
                    ))}
                  </div>
                  <p className="text-gray-300 mb-6 leading-relaxed">&ldquo;{item.quote}&rdquo;</p>
                  <p className="text-sm text-gray-500">{item.author}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 最終CTA - ブランドストーリーの「良い結果」 */}
        <section className="py-20 md:py-28 bg-[#0a0a0a] relative overflow-hidden">
          <div className="absolute inset-0 bg-grid-pattern opacity-20" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#d4af37]/5 rounded-full blur-3xl" />
          
          <div className="container mx-auto px-4 relative z-10">
            <div className="max-w-3xl mx-auto">
              <div className="bg-gradient-to-br from-[#1a1a1a] to-[#0f0f0f] rounded-3xl p-10 md:p-16 border border-[#2a2a2a] text-center">
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#d4af37]/10 border border-[#d4af37]/30 mb-8">
                  <Sparkles className="w-4 h-4 text-[#d4af37]" />
                  <span className="text-sm text-[#d4af37] font-medium">今すぐ始める</span>
                </div>

                <h2 className="text-3xl md:text-4xl font-bold mb-6">
                  デートで失敗しない
                  <br />
                  お店選びを始めませんか？
                </h2>

                <p className="text-gray-400 mb-8 max-w-xl mx-auto">
                  検索は無料。プレミアム機能（ランキング・レビュー・デート特化情報）は
                  <span className="text-[#d4af37] font-semibold">7日間無料</span>で試せます。
                </p>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-8">
                  <Link
                    href="/search"
                    className="group btn-premium px-10 py-4 text-lg flex items-center gap-2"
                  >
                    今すぐ無料で検索
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </Link>
                  <Link
                    href="/subscription"
                    className="flex items-center gap-2 px-8 py-4 rounded-lg border border-[#2a2a2a] hover:border-[#d4af37] hover:bg-[#1a1a1a] transition-all text-gray-300 hover:text-white"
                  >
                    <Crown className="w-5 h-5 text-[#d4af37]" />
                    プレミアムプランを見る
                  </Link>
                </div>

                <div className="flex items-center justify-center gap-6 text-sm text-gray-500">
                  <span className="flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4 text-[#d4af37]" />
                    検索は無料
                  </span>
                  <span className="flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4 text-[#d4af37]" />
                    7日間無料トライアル
                  </span>
                  <span className="flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4 text-[#d4af37]" />
                    いつでも解約可能
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
