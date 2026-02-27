import type { Metadata, Viewport } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'ちかスーパー | 近所の最安値を一目で',
  description: '住んでいるエリアの近所のスーパーの最安値を商品ごとに比較。今日どこに買いに行けばいいか一目でわかります。',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ja">
      <body className="bg-orange-50 min-h-screen" style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans JP", sans-serif' }}>
        <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-sm border-b border-orange-100 shadow-sm">
          <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
            <a href="/" className="flex items-center gap-2">
              <span className="text-2xl">🛒</span>
              <div>
                <h1 className="text-lg font-bold text-orange-600 leading-none">ちかスーパー</h1>
                <p className="text-xs text-gray-500 leading-none">近所の最安値を一目で</p>
              </div>
            </a>
            <div className="flex items-center gap-2">
              <span className="text-xs text-green-600 bg-green-50 px-2 py-1 rounded-full font-medium">
                ● リアルタイム更新
              </span>
            </div>
          </div>
        </header>
        <main className="max-w-2xl mx-auto">
          {children}
        </main>
        <footer className="max-w-2xl mx-auto px-4 py-6 text-center text-xs text-gray-400 mt-8">
          <p>価格情報はユーザーの皆さんが報告しています。最新情報のご協力をお願いします。</p>
          <p className="mt-1">© 2024 ちかスーパー</p>
        </footer>
      </body>
    </html>
  )
}
