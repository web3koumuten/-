'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Supermarket, Product } from '@/lib/db'

interface Props {
  areaId: number
  areaName: string
  supermarkets: Supermarket[]
  products: Product[]
}

interface CategoryGroup {
  categoryName: string
  categoryIcon: string
  products: Product[]
}

function groupProductsByCategory(products: Product[]): CategoryGroup[] {
  const map = new Map<string, CategoryGroup>()
  for (const p of products) {
    if (!map.has(p.category_name)) {
      map.set(p.category_name, {
        categoryName: p.category_name,
        categoryIcon: p.category_icon,
        products: [],
      })
    }
    map.get(p.category_name)!.products.push(p)
  }
  return Array.from(map.values())
}

type SubmitStatus = 'idle' | 'loading' | 'success' | 'error'

export default function PriceSubmitForm({ areaId, areaName, supermarkets, products }: Props) {
  const router = useRouter()
  const [supermarketId, setSupermarketId] = useState<number | null>(null)
  const [productId, setProductId] = useState<number | null>(null)
  const [price, setPrice] = useState('')
  const [reporterName, setReporterName] = useState('')
  const [status, setStatus] = useState<SubmitStatus>('idle')
  const [errorMsg, setErrorMsg] = useState('')
  const [successCount, setSuccessCount] = useState(0)
  const priceRef = useRef<HTMLInputElement>(null)

  const categories = groupProductsByCategory(products)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!supermarketId || !productId || !price) {
      setErrorMsg('スーパー・商品・価格をすべて入力してください')
      return
    }

    const priceNum = Number(price)
    if (isNaN(priceNum) || priceNum < 1 || priceNum > 100000) {
      setErrorMsg('価格は1〜100,000円の範囲で入力してください')
      return
    }

    setStatus('loading')
    setErrorMsg('')

    try {
      const res = await fetch('/api/prices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          supermarket_id: supermarketId,
          product_id: productId,
          price: priceNum,
          reporter_name: reporterName || '匿名',
          area_id: areaId,
        }),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || '送信に失敗しました')
      }

      setStatus('success')
      setSuccessCount(prev => prev + 1)
      setPrice('')
      setProductId(null)

      // Reset form after showing success
      setTimeout(() => {
        setStatus('idle')
        priceRef.current?.focus()
      }, 1500)
    } catch (err) {
      setStatus('error')
      setErrorMsg(err instanceof Error ? err.message : '送信エラーが発生しました')
    }
  }

  const selectedStore = supermarkets.find(s => s.id === supermarketId)
  const selectedProduct = products.find(p => p.id === productId)

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Success notification */}
      {successCount > 0 && (
        <div className="bg-green-50 border border-green-200 rounded-2xl p-4 flex items-center gap-3">
          <span className="text-2xl">🎉</span>
          <div>
            <p className="text-green-700 font-bold text-sm">ありがとうございます！</p>
            <p className="text-green-600 text-xs">
              {successCount}件の価格情報を登録しました。引き続き報告できます！
            </p>
          </div>
        </div>
      )}

      {/* Step 1: Select store */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
        <h3 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
          <span className="w-6 h-6 rounded-full bg-orange-500 text-white text-xs flex items-center justify-center font-black">1</span>
          スーパーを選ぶ
        </h3>
        <div className="grid grid-cols-1 gap-2">
          {supermarkets.map(store => (
            <button
              key={store.id}
              type="button"
              onClick={() => setSupermarketId(store.id)}
              className={`flex items-center gap-3 p-3 rounded-xl border-2 text-left transition-all ${
                supermarketId === store.id
                  ? 'border-orange-500 bg-orange-50'
                  : 'border-gray-200 hover:border-orange-200'
              }`}
            >
              <div
                className="w-3 h-3 rounded-full flex-shrink-0"
                style={{ backgroundColor: store.color }}
              />
              <div className="flex-1 min-w-0">
                <p className="font-medium text-gray-800 text-sm">{store.name}</p>
                <p className="text-xs text-gray-400">{store.address}</p>
              </div>
              {supermarketId === store.id && (
                <span className="text-orange-500 font-bold text-lg">✓</span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Step 2: Select product */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
        <h3 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
          <span className="w-6 h-6 rounded-full bg-orange-500 text-white text-xs flex items-center justify-center font-black">2</span>
          商品を選ぶ
        </h3>
        <div className="space-y-3">
          {categories.map(cat => (
            <div key={cat.categoryName}>
              <p className="text-xs font-semibold text-gray-400 mb-1.5">
                {cat.categoryIcon} {cat.categoryName}
              </p>
              <div className="flex flex-wrap gap-2">
                {cat.products.map(product => (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => setProductId(product.id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                      productId === product.id
                        ? 'border-orange-500 bg-orange-500 text-white'
                        : 'border-gray-200 bg-gray-50 text-gray-600 hover:border-orange-300 hover:bg-orange-50'
                    }`}
                  >
                    {product.name.replace(/（.*?）/, '')}
                    <span className="opacity-70">({product.unit})</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Step 3: Enter price */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
        <h3 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
          <span className="w-6 h-6 rounded-full bg-orange-500 text-white text-xs flex items-center justify-center font-black">3</span>
          価格を入力
        </h3>

        {/* Preview */}
        {(selectedStore || selectedProduct) && (
          <div className="bg-orange-50 rounded-xl p-3 mb-3 text-xs text-gray-600">
            {selectedStore && <p>🏪 {selectedStore.name}</p>}
            {selectedProduct && <p>🛍️ {selectedProduct.name}</p>}
          </div>
        )}

        <div className="flex items-center gap-2">
          <span className="text-2xl font-bold text-gray-400">¥</span>
          <input
            ref={priceRef}
            type="number"
            inputMode="numeric"
            value={price}
            onChange={e => setPrice(e.target.value)}
            placeholder="198"
            min="1"
            max="100000"
            className="flex-1 text-2xl font-bold text-gray-800 border-b-2 border-gray-300 focus:border-orange-500 outline-none pb-1 bg-transparent placeholder-gray-300"
          />
          <span className="text-gray-500 text-sm">円</span>
        </div>

        {/* Reporter name */}
        <div className="mt-4">
          <label className="text-xs text-gray-500 mb-1 block">
            あなたのニックネーム（任意）
          </label>
          <input
            type="text"
            value={reporterName}
            onChange={e => setReporterName(e.target.value)}
            placeholder="匿名"
            maxLength={20}
            className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:border-orange-400 outline-none"
          />
        </div>
      </div>

      {/* Error message */}
      {errorMsg && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-red-600 text-sm">
          ⚠️ {errorMsg}
        </div>
      )}

      {/* Submit button */}
      <button
        type="submit"
        disabled={status === 'loading' || !supermarketId || !productId || !price}
        className={`w-full py-4 rounded-2xl font-black text-lg transition-all shadow-md ${
          status === 'success'
            ? 'bg-green-500 text-white'
            : status === 'loading'
            ? 'bg-orange-300 text-white cursor-not-allowed'
            : !supermarketId || !productId || !price
            ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
            : 'bg-orange-500 text-white hover:bg-orange-600 active:scale-95'
        }`}
      >
        {status === 'success'
          ? '✓ 報告しました！'
          : status === 'loading'
          ? '送信中...'
          : '価格を報告する 📤'}
      </button>

      {/* Back link */}
      <div className="text-center">
        <button
          type="button"
          onClick={() => router.push(`/${areaId}`)}
          className="text-sm text-gray-500 hover:text-orange-500"
        >
          ← 価格比較に戻る
        </button>
      </div>
    </form>
  )
}
