import { NextRequest, NextResponse } from 'next/server'
import { getLatestPricesForArea, insertPriceReport, getSupermarketsByArea, getProducts } from '@/lib/db'

export const dynamic = 'force-dynamic'

export function GET(request: NextRequest) {
  const areaId = request.nextUrl.searchParams.get('areaId')
  if (!areaId) {
    return NextResponse.json({ error: 'areaId is required' }, { status: 400 })
  }

  try {
    const prices = getLatestPricesForArea(Number(areaId))
    return NextResponse.json(prices)
  } catch (error) {
    console.error('Error fetching prices:', error)
    return NextResponse.json({ error: 'Failed to fetch prices' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { supermarket_id, product_id, price, reporter_name, area_id } = body

    if (!supermarket_id || !product_id || !price) {
      return NextResponse.json({ error: 'supermarket_id, product_id, price are required' }, { status: 400 })
    }

    if (price < 1 || price > 100000) {
      return NextResponse.json({ error: '価格は1円〜100,000円の範囲で入力してください' }, { status: 400 })
    }

    // Validate supermarket belongs to area
    if (area_id) {
      const supermarkets = getSupermarketsByArea(Number(area_id))
      const validIds = supermarkets.map(s => s.id)
      if (!validIds.includes(Number(supermarket_id))) {
        return NextResponse.json({ error: 'Invalid supermarket for this area' }, { status: 400 })
      }
    }

    // Validate product exists
    const products = getProducts()
    const validProductIds = products.map(p => p.id)
    if (!validProductIds.includes(Number(product_id))) {
      return NextResponse.json({ error: 'Invalid product' }, { status: 400 })
    }

    insertPriceReport(
      Number(supermarket_id),
      Number(product_id),
      Number(price),
      reporter_name || '匿名'
    )

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error inserting price report:', error)
    return NextResponse.json({ error: 'Failed to submit price' }, { status: 500 })
  }
}
