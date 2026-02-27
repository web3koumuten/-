import { NextResponse } from 'next/server'
import { isSeeded } from '@/lib/db'
import { execSync } from 'child_process'
import path from 'path'

export const dynamic = 'force-dynamic'

export function GET() {
  try {
    if (!isSeeded()) {
      execSync(`npx tsx ${path.join(process.cwd(), 'scripts/seed.ts')}`, {
        cwd: process.cwd(),
      })
    }
    return NextResponse.json({ seeded: true })
  } catch (error) {
    console.error('Seed error:', error)
    return NextResponse.json({ error: 'Seed failed' }, { status: 500 })
  }
}
