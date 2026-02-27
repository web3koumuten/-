import { NextRequest, NextResponse } from 'next/server'
import { getSupermarketsByArea } from '@/lib/db'

export const dynamic = 'force-dynamic'

export function GET(request: NextRequest) {
  const areaId = request.nextUrl.searchParams.get('areaId')
  if (!areaId) {
    return NextResponse.json({ error: 'areaId is required' }, { status: 400 })
  }

  try {
    const supermarkets = getSupermarketsByArea(Number(areaId))
    return NextResponse.json(supermarkets)
  } catch (error) {
    console.error('Error fetching supermarkets:', error)
    return NextResponse.json({ error: 'Failed to fetch supermarkets' }, { status: 500 })
  }
}
