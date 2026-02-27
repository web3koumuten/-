'use client'

import { useState, useEffect, useCallback } from 'react'
import { LatestPrice, Supermarket } from '@/lib/db'
import { formatPrice, formatRelativeTime, isOldPrice } from '@/lib/utils'

interface Props {
  prices: LatestPrice[]
  supermarkets: Supermarket[]
  areaId: number
}

interface ProductGroup {
  productId: number
  productName: string
  productUnit: string
  categoryId: number
  categoryName: string
  categoryIcon: string
  prices: {
    supermarketId: number
    supermarketName: string
    supermarketColor: string
    price: number
    reportedAt: string
    reporterName: string
    isCheapest: boolean
  }[]
  minPrice: number
}

interface CategoryGroup {
  categoryId: number
  categoryName: string
  categoryIcon: string
  products: ProductGroup[]
}

function buildProductGroups(prices: LatestPrice[], supermarkets: Supermarket[]): CategoryGroup[] {
  const productMap = new Map<number, ProductGroup>()

  for (const price of prices) {
    if (!productMap.has(price.product_id)) {
      productMap.set(price.product_id, {
        productId: price.product_id,
        productName: price.product_name,
        productUnit: price.product_unit,
        categoryId: price.category_id,
        categoryName: price.category_name,
        categoryIcon: price.category_icon,
        prices: [],
        minPrice: Infinity,
      })
    }
    const group = productMap.get(price.product_id)!
    group.prices.push({
      supermarketId: price.supermarket_id,
      supermarketName: price.supermarket_name,
      supermarketColor: price.supermarket_color,
      price: price.price,
      reportedAt: price.reported_at,
      reporterName: price.reporter_name,
      isCheapest: false,
    })
    group.minPrice = Math.min(group.minPrice, price.price)
  }

  // Mark cheapest
  for (const group of productMap.values()) {
    for (const p of group.prices) {
      p.isCheapest = p.price <= group.minPrice * 1.01
    }
    // Sort by price asc
    group.prices.sort((a, b) => a.price - b.price)
  }

  // Group by category
  const categoryMap = new Map<number, CategoryGroup>()
  for (const group of productMap.values()) {
    if (!categoryMap.has(group.categoryId)) {
      categoryMap.set(group.categoryId, {
        categoryId: group.categoryId,
        categoryName: group.categoryName,
        categoryIcon: group.categoryIcon,
        products: [],
      })
    }
    categoryMap.get(group.categoryId)!.products.push(group)
  }

  const result = Array.from(categoryMap.values())
  result.sort((a, b) => a.categoryId - b.categoryId)
  for (const cat of result) {
    cat.products.sort((a, b) => a.productId - b.productId)
  }

  return result
}

export default function PriceComparison({ prices, supermarkets, areaId }: Props) {
  const [categories, setCategories] = useState<CategoryGroup[]>(() => buildProductGroups(prices, supermarkets))
  const [activeCategory, setActiveCategory] = useState<number | null>(null)
  const [filterStore, setFilterStore] = useState<number | null>(null)
  const [lastUpdated, setLastUpdated] = useState(new Date())
  const [isRefreshing, setIsRefreshing] = useState(false)

  // Set first category as active
  useEffect(() => {
    if (categories.length > 0 && activeCategory === null) {
      setActiveCategory(categories[0].categoryId)
    }
  }, [categories, activeCategory])

  const refresh = useCallback(async () => {
    setIsRefreshing(true)
    try {
      const res = await fetch(`/api/prices?areaId=${areaId}`, { cache: 'no-store' })
      if (res.ok) {
        const newPrices: LatestPrice[] = await res.json()
        setCategories(buildProductGroups(newPrices, supermarkets))
        setLastUpdated(new Date())
      }
    } catch (e) {
      console.error('Refresh failed:', e)
    } finally {
      setIsRefreshing(false)
    }
  }, [areaId, supermarkets])

  // Auto-refresh every 5 minutes
  useEffect(() => {
    const interval = setInterval(refresh, 5 * 60 * 1000)
    return () => clearInterval(interval)
  }, [refresh])

  const activeCategories = categories.filter(cat =>
    filterStore === null || cat.products.some(p => p.prices.some(pr => pr.supermarketId === filterStore))
  )
  const currentCategory = activeCategories.find(c => c.categoryId === activeCategory) ?? activeCategories[0]

  return (
    <div>
      {/* Controls */}
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-bold text-gray-800 flex items-center gap-1.5">
          <span>📋</span>
          <span>商品別価格比較</span>
        </h3>
        <button
          onClick={refresh}
          disabled={isRefreshing}
          className="flex items-center gap-1 text-xs text-orange-500 font-medium disabled:opacity-50"
        >
          <span className={isRefreshing ? 'animate-spin' : ''}>🔄</span>
          <span>{isRefreshing ? '更新中...' : '更新'}</span>
        </button>
      </div>

      {/* Last updated */}
      <p className="text-xs text-gray-400 mb-3">
        最終更新: {lastUpdated.toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' })}
      </p>

      {/* Store filter */}
      {supermarkets.length > 0 && (
        <div className="mb-4">
          <p className="text-xs text-gray-500 mb-2">スーパーで絞り込み:</p>
          <div className="flex gap-2 overflow-x-auto pb-1">
            <button
              onClick={() => setFilterStore(null)}
              className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                filterStore === null
                  ? 'bg-gray-800 text-white'
                  : 'bg-white border border-gray-200 text-gray-600 hover:border-gray-400'
              }`}
            >
              すべて
            </button>
            {supermarkets.map(store => (
              <button
                key={store.id}
                onClick={() => setFilterStore(filterStore === store.id ? null : store.id)}
                className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                  filterStore === store.id
                    ? 'text-white'
                    : 'bg-white border border-gray-200 text-gray-600 hover:border-gray-400'
                }`}
                style={filterStore === store.id ? { backgroundColor: store.color } : {}}
              >
                {store.name.split(' ')[0]}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Category tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2 mb-4">
        {categories.map(cat => (
          <button
            key={cat.categoryId}
            onClick={() => setActiveCategory(cat.categoryId)}
            className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-all ${
              activeCategory === cat.categoryId
                ? 'bg-orange-500 text-white shadow-md'
                : 'bg-white border border-gray-200 text-gray-600 hover:border-orange-300'
            }`}
          >
            <span>{cat.categoryIcon}</span>
            <span className="whitespace-nowrap">{cat.categoryName}</span>
          </button>
        ))}
      </div>

      {/* Products in selected category */}
      {currentCategory && (
        <div className="space-y-3">
          {currentCategory.products.map(product => {
            const displayPrices = filterStore !== null
              ? product.prices.filter(p => p.supermarketId === filterStore)
              : product.prices

            if (displayPrices.length === 0) return null

            return (
              <ProductCard
                key={product.productId}
                product={product}
                displayPrices={displayPrices}
                supermarkets={supermarkets}
              />
            )
          })}
        </div>
      )}

      {categories.length === 0 && (
        <div className="bg-white rounded-2xl p-8 text-center shadow-sm border border-gray-100">
          <div className="text-4xl mb-3">🔍</div>
          <p className="text-gray-500 font-medium">価格情報がまだありません</p>
          <p className="text-gray-400 text-sm mt-1">最初の価格を報告してみましょう！</p>
        </div>
      )}
    </div>
  )
}

interface ProductCardProps {
  product: ProductGroup
  displayPrices: ProductGroup['prices']
  supermarkets: Supermarket[]
}

function ProductCard({ product, displayPrices, supermarkets }: ProductCardProps) {
  const [expanded, setExpanded] = useState(false)
  const cheapest = displayPrices[0]
  const showPrices = expanded ? displayPrices : displayPrices.slice(0, 3)

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      {/* Product header */}
      <div className="px-4 py-3 bg-gray-50 border-b border-gray-100">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="font-bold text-gray-800 text-sm">{product.productName}</h4>
            <p className="text-xs text-gray-400">単位: {product.productUnit}</p>
          </div>
          {cheapest && (
            <div className="text-right">
              <p className="text-xs text-gray-400">最安値</p>
              <p className="text-lg font-black text-green-600">
                {formatPrice(product.minPrice)}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Price list */}
      <div className="divide-y divide-gray-50">
        {showPrices.map((priceEntry) => (
          <div
            key={priceEntry.supermarketId}
            className={`px-4 py-3 flex items-center gap-3 ${
              priceEntry.isCheapest ? 'bg-green-50' : ''
            }`}
          >
            {/* Store color indicator */}
            <div
              className="w-2.5 h-2.5 rounded-full flex-shrink-0"
              style={{ backgroundColor: priceEntry.supermarketColor }}
            />

            {/* Store name */}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-700 truncate">
                {priceEntry.supermarketName}
              </p>
              <div className="flex items-center gap-2 mt-0.5">
                <p className="text-xs text-gray-400">
                  {formatRelativeTime(priceEntry.reportedAt)}
                </p>
                {isOldPrice(priceEntry.reportedAt) && (
                  <span className="text-xs text-amber-500 bg-amber-50 px-1.5 py-0.5 rounded-full">
                    古い情報
                  </span>
                )}
                <p className="text-xs text-gray-400">
                  by {priceEntry.reporterName}
                </p>
              </div>
            </div>

            {/* Price */}
            <div className="flex items-center gap-2 flex-shrink-0">
              {priceEntry.isCheapest && (
                <span className="text-xs bg-green-500 text-white px-2 py-0.5 rounded-full font-bold">
                  最安値
                </span>
              )}
              <p className={`text-base font-bold ${
                priceEntry.isCheapest ? 'text-green-600' : 'text-gray-700'
              }`}>
                {formatPrice(priceEntry.price)}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Show more */}
      {displayPrices.length > 3 && (
        <button
          onClick={() => setExpanded(!expanded)}
          className="w-full py-2 text-xs text-orange-500 font-medium bg-orange-50 hover:bg-orange-100 transition-colors"
        >
          {expanded
            ? '▲ 閉じる'
            : `▼ 残り${displayPrices.length - 3}件のスーパーを表示`}
        </button>
      )}
    </div>
  )
}
