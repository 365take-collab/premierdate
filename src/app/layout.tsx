import type { Metadata } from "next";
import { Noto_Sans_JP, Noto_Serif_JP } from "next/font/google";
import "./globals.css";
import SessionProvider from "@/components/SessionProvider";

const notoSansJP = Noto_Sans_JP({
  variable: "--font-noto-sans-jp",
  subsets: ["latin"],
  weight: ["300", "400", "500", "700", "900"],
  display: "swap",
});

const notoSerifJP = Noto_Serif_JP({
  variable: "--font-noto-serif-jp",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "プレミアデート - デートで失敗しない、最適なお店を見つける",
  description: "用途別検索で5分で最適なお店が見つかる。横並び席・客層・ホテル距離などデート特化の情報を提供する唯一のグルメ検索サービス",
  keywords: ["デート", "レストラン", "お店選び", "グルメ", "横並び席", "デート向け"],
  openGraph: {
    title: "プレミアデート - デートで失敗しない、最適なお店を見つける",
    description: "用途別検索で5分で最適なお店が見つかる。デート特化のグルメ検索サービス",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body
        className={`${notoSansJP.variable} ${notoSerifJP.variable} antialiased`}
        style={{ fontFamily: 'var(--font-noto-sans-jp), "Noto Sans JP", sans-serif' }}
      >
        <SessionProvider>
          {children}
        </SessionProvider>
      </body>
    </html>
  );
}
