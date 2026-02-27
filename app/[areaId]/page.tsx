import { notFound } from 'next/navigation'
import { getAreaById, getSupermarketsByArea, getLatestPricesForArea, LatestPrice, Supermarket } from '@/lib/db'
import PriceComparison from '@/components/PriceComparison'
import TodayRecommendation from '@/components/TodayRecommendation'
import Link from 'next/link'

export const dynamic = 'force-dynamic'
export const revalidate = 0

interface PageProps {
  params: { areaId: string }
}

export default function AreaPage({ params }: PageProps) {
  const areaId = Number(params.areaId)
  if (isNaN(areaId)) notFound()

  const area = getAreaById(areaId)
  if (!area) notFound()

  const supermarkets = getSupermarketsByArea(areaId)
  const prices = getLatestPricesForArea(areaId)

  // Calculate today's recommendation
  const recommendation = calcRecommendation(supermarkets, prices)

  return (
    <div className="pb-24">
      {/* Breadcrumb + actions */}
      <div className="px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-1 text-sm text-gray-500">
          <Link href="/" className="hover:text-orange-500">トップ</Link>
          <span>›</span>
          <span className="text-gray-800 font-medium">{area.name}</span>
        </div>
        <Link
          href={`/${areaId}/submit`}
          className="flex items-center gap-1 bg-orange-500 text-white text-xs font-bold px-3 py-2 rounded-full shadow-md hover:bg-orange-600 transition-colors active:scale-95"
        >
          <span>＋</span>
          <span>価格を報告</span>
        </Link>
      </div>

      {/* Today's recommendation */}
      <div className="px-4 mb-4">
        <TodayRecommendation
          recommendation={recommendation}
          supermarkets={supermarkets}
          areaName={area.name}
        />
      </div>

      {/* Price comparison */}
      <div className="px-4">
        <PriceComparison
          prices={prices}
          supermarkets={supermarkets}
          areaId={areaId}
        />
      </div>
    </div>
  )
}

interface Recommendation {
  topStore: Supermarket | null
  savings: number
  cheapCount: number
  totalProducts: number
  storeScores: { store: Supermarket; avgPrice: number; cheapCount: number; coverage: number }[]
}

function calcRecommendation(supermarkets: Supermarket[], prices: LatestPrice[]): Recommendation {
  if (supermarkets.length === 0 || prices.length === 0) {
    return { topStore: null, savings: 0, cheapCount: 0, totalProducts: 0, storeScores: [] }
  }

  // Get unique products
  const productIds = [...new Set(prices.map(p => p.product_id))]

  // For each product, find the minimum price
  const minPricePerProduct: Record<number, number> = {}
  for (const productId of productIds) {
    const productPrices = prices.filter(p => p.product_id === productId)
    minPricePerProduct[productId] = Math.min(...productPrices.map(p => p.price))
  }

  // Score each store
  const storeScores = supermarkets.map(store => {
    const storePrices = prices.filter(p => p.supermarket_id === store.id)
    const coverage = storePrices.length / Math.max(productIds.length, 1)

    let totalPrice = 0
    let cheapCount = 0

    for (const sp of storePrices) {
      totalPrice += sp.price
      if (sp.price <= minPricePerProduct[sp.product_id] * 1.01) {
        cheapCount++
      }
    }

    const avgPrice = storePrices.length > 0 ? totalPrice / storePrices.length : 999999

    return { store, avgPrice, cheapCount, coverage }
  })

  // Sort by cheapCount desc, then avgPrice asc
  storeScores.sort((a, b) => {
    if (b.cheapCount !== a.cheapCount) return b.cheapCount - a.cheapCount
    return a.avgPrice - b.avgPrice
  })

  const topScore = storeScores[0]
  const secondScore = storeScores[1]

  // Calculate savings vs second best
  let savings = 0
  if (topScore && secondScore) {
    const topProducts = prices.filter(p => p.supermarket_id === topScore.store.id)
    const secondProducts = prices.filter(p => p.supermarket_id === secondScore.store.id)

    let topTotal = 0, secondTotal = 0, commonCount = 0
    for (const tp of topProducts) {
      const sp = secondProducts.find(p => p.product_id === tp.product_id)
      if (sp) {
        topTotal += tp.price
        secondTotal += sp.price
        commonCount++
      }
    }

    if (commonCount > 0) {
      savings = Math.max(0, secondTotal - topTotal)
    }
  }

  return {
    topStore: topScore?.store ?? null,
    savings,
    cheapCount: topScore?.cheapCount ?? 0,
    totalProducts: productIds.length,
    storeScores: storeScores.slice(0, 4),
  }
}
