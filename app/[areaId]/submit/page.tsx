import { notFound } from 'next/navigation'
import { getAreaById, getSupermarketsByArea, getProducts } from '@/lib/db'
import PriceSubmitForm from '@/components/PriceSubmitForm'
import Link from 'next/link'

export const dynamic = 'force-dynamic'

interface PageProps {
  params: { areaId: string }
}

export default function SubmitPage({ params }: PageProps) {
  const areaId = Number(params.areaId)
  if (isNaN(areaId)) notFound()

  const area = getAreaById(areaId)
  if (!area) notFound()

  const supermarkets = getSupermarketsByArea(areaId)
  const products = getProducts()

  return (
    <div className="px-4 py-4 pb-24">
      {/* Breadcrumb */}
      <div className="flex items-center gap-1 text-sm text-gray-500 mb-4">
        <Link href="/" className="hover:text-orange-500">トップ</Link>
        <span>›</span>
        <Link href={`/${areaId}`} className="hover:text-orange-500">{area.name}</Link>
        <span>›</span>
        <span className="text-gray-800 font-medium">価格を報告</span>
      </div>

      {/* Hero */}
      <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-2xl p-5 mb-6 text-white">
        <div className="text-3xl mb-2">📝</div>
        <h2 className="text-xl font-black mb-1">価格を報告する</h2>
        <p className="text-white/80 text-sm">
          スーパーで見つけた価格をみんなに教えてください！<br />
          最新情報で主婦の買い物をお得に！
        </p>
      </div>

      <PriceSubmitForm
        areaId={areaId}
        areaName={area.name}
        supermarkets={supermarkets}
        products={products}
      />
    </div>
  )
}
