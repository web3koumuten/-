'use client'

import { Supermarket } from '@/lib/db'

interface StoreScore {
  store: Supermarket
  avgPrice: number
  cheapCount: number
  coverage: number
}

interface Recommendation {
  topStore: Supermarket | null
  savings: number
  cheapCount: number
  totalProducts: number
  storeScores: StoreScore[]
}

interface Props {
  recommendation: Recommendation
  supermarkets: Supermarket[]
  areaName: string
}

export default function TodayRecommendation({ recommendation, supermarkets, areaName }: Props) {
  const { topStore, savings, cheapCount, totalProducts, storeScores } = recommendation

  if (!topStore) {
    return (
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-orange-100">
        <p className="text-gray-500 text-sm text-center py-4">
          {areaName}のスーパー情報を読み込み中...
        </p>
      </div>
    )
  }

  const today = new Date().toLocaleDateString('ja-JP', {
    month: 'long',
    day: 'numeric',
    weekday: 'short',
  })

  return (
    <div
      className="rounded-2xl overflow-hidden shadow-md"
      style={{ background: `linear-gradient(135deg, ${topStore.color}ee, ${topStore.color}aa)` }}
    >
      {/* Header */}
      <div className="px-5 pt-4 pb-2">
        <div className="flex items-center justify-between mb-1">
          <span className="text-white/80 text-xs font-medium">{today}</span>
          <span className="bg-white/20 text-white text-xs px-2 py-0.5 rounded-full">
            {areaName}のおすすめ
          </span>
        </div>
        <p className="text-white/90 text-sm font-medium">今日はここに行こう！</p>
      </div>

      {/* Main recommendation */}
      <div className="px-5 pb-4">
        <div className="flex items-end gap-3 mb-3">
          <div className="flex-1">
            <h2 className="text-white text-2xl font-black leading-tight">
              🏪 {topStore.name}
            </h2>
            <p className="text-white/80 text-xs mt-1">{topStore.address}</p>
          </div>
          <div className="text-right">
            <div className="bg-white/20 rounded-xl px-3 py-2 text-center">
              <p className="text-white font-black text-2xl">
                {cheapCount}品
              </p>
              <p className="text-white/80 text-xs">が最安値</p>
            </div>
          </div>
        </div>

        {savings > 0 && (
          <div className="bg-white/20 rounded-xl px-4 py-2.5 mb-3 flex items-center gap-2">
            <span className="text-xl">💰</span>
            <div>
              <p className="text-white text-sm font-bold">
                他店と比べて最大 ¥{savings.toLocaleString('ja-JP')} お得！
              </p>
              <p className="text-white/70 text-xs">共通商品の合計金額比較</p>
            </div>
          </div>
        )}
      </div>

      {/* Store ranking bar */}
      <div className="bg-black/10 px-4 py-3">
        <p className="text-white/70 text-xs mb-2 font-medium">本日のコスパランキング</p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {storeScores.map((score, index) => (
            <div
              key={score.store.id}
              className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium ${
                index === 0
                  ? 'bg-white text-gray-800'
                  : 'bg-white/20 text-white'
              }`}
            >
              <span>{['🥇', '🥈', '🥉', '4️⃣'][index]}</span>
              <span className="max-w-[80px] truncate">{score.store.name.split(' ')[0]}</span>
              <span className={index === 0 ? 'text-orange-500 font-bold' : 'text-white/70'}>
                {score.cheapCount}品
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
