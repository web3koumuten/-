'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Area } from '@/lib/db'

interface Props {
  grouped: Record<string, Area[]>
}

export default function AreaSelector({ grouped }: Props) {
  const router = useRouter()
  const [selected, setSelected] = useState<number | null>(null)

  const prefectureOrder = ['東京都', '神奈川県', '埼玉県', '千葉県']
  const sortedPrefectures = Object.keys(grouped).sort(
    (a, b) => prefectureOrder.indexOf(a) - prefectureOrder.indexOf(b)
  )

  function handleSelect(areaId: number) {
    setSelected(areaId)
    router.push(`/${areaId}`)
  }

  return (
    <div className="space-y-4">
      {sortedPrefectures.map((prefecture) => (
        <div key={prefecture}>
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
            {prefecture}
          </p>
          <div className="grid grid-cols-2 gap-2">
            {grouped[prefecture].map((area) => (
              <button
                key={area.id}
                onClick={() => handleSelect(area.id)}
                className={`flex items-center gap-2 px-4 py-3 rounded-xl border-2 text-sm font-medium transition-all duration-150 ${
                  selected === area.id
                    ? 'border-orange-500 bg-orange-50 text-orange-700'
                    : 'border-gray-200 bg-white text-gray-700 hover:border-orange-300 hover:bg-orange-50 active:scale-95'
                }`}
              >
                <span className="text-base">📍</span>
                <span>{area.name}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
