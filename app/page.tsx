import { getAreas, isSeeded } from '@/lib/db'
import { execSync } from 'child_process'
import path from 'path'
import AreaSelector from '@/components/AreaSelector'

export const dynamic = 'force-dynamic'

export default function Home() {
  // Auto-seed on first visit
  if (!isSeeded()) {
    try {
      execSync(`npx tsx ${path.join(process.cwd(), 'scripts/seed.ts')}`, {
        cwd: process.cwd(),
        stdio: 'inherit',
      })
    } catch (e) {
      console.error('Seed failed:', e)
    }
  }

  const areas = getAreas()

  // Group areas by prefecture
  const grouped = areas.reduce<Record<string, typeof areas>>((acc, area) => {
    if (!acc[area.prefecture]) acc[area.prefecture] = []
    acc[area.prefecture].push(area)
    return acc
  }, {})

  return (
    <div className="px-4 py-6">
      {/* Hero */}
      <div className="text-center mb-8">
        <div className="text-5xl mb-3">🛒</div>
        <h2 className="text-2xl font-bold text-gray-800 mb-2">
          今日、どこで買う？
        </h2>
        <p className="text-gray-600 text-sm leading-relaxed">
          エリアを選ぶと、近所のスーパーの<br />
          <span className="text-orange-600 font-semibold">商品ごとの最安値</span>を一覧でお知らせします
        </p>
      </div>

      {/* Features */}
      <div className="grid grid-cols-3 gap-3 mb-8">
        <div className="bg-white rounded-2xl p-3 text-center shadow-sm border border-orange-100">
          <div className="text-2xl mb-1">💰</div>
          <p className="text-xs font-medium text-gray-700">最安値<br />ハイライト</p>
        </div>
        <div className="bg-white rounded-2xl p-3 text-center shadow-sm border border-orange-100">
          <div className="text-2xl mb-1">🏪</div>
          <p className="text-xs font-medium text-gray-700">今日の<br />おすすめ店</p>
        </div>
        <div className="bg-white rounded-2xl p-3 text-center shadow-sm border border-orange-100">
          <div className="text-2xl mb-1">⏱️</div>
          <p className="text-xs font-medium text-gray-700">リアルタイム<br />更新</p>
        </div>
      </div>

      {/* Area Selection */}
      <div className="bg-white rounded-2xl shadow-sm border border-orange-100 p-5">
        <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
          <span className="text-orange-500">📍</span>
          お住まいのエリアを選んでください
        </h3>
        <AreaSelector grouped={grouped} />
      </div>

      {/* How it works */}
      <div className="mt-6 bg-orange-50 rounded-2xl p-4 border border-orange-100">
        <h3 className="font-bold text-gray-700 mb-3 text-sm">使い方</h3>
        <div className="space-y-2">
          {[
            { icon: '1️⃣', text: 'エリアを選択する' },
            { icon: '2️⃣', text: '商品ごとの最安値をチェック' },
            { icon: '3️⃣', text: '今日のおすすめスーパーへGO！' },
            { icon: '4️⃣', text: '見つけた価格をみんなに共有' },
          ].map((step) => (
            <div key={step.icon} className="flex items-center gap-3 text-sm text-gray-600">
              <span>{step.icon}</span>
              <span>{step.text}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
