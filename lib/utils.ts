import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'
import 'dayjs/locale/ja'

dayjs.extend(relativeTime)
dayjs.locale('ja')

export function formatRelativeTime(dateStr: string): string {
  const date = dayjs(dateStr)
  const now = dayjs()
  const diffMinutes = now.diff(date, 'minute')

  if (diffMinutes < 1) return 'たった今'
  if (diffMinutes < 60) return `${diffMinutes}分前`
  const diffHours = now.diff(date, 'hour')
  if (diffHours < 24) return `${diffHours}時間前`
  const diffDays = now.diff(date, 'day')
  if (diffDays < 7) return `${diffDays}日前`
  return date.format('M月D日')
}

export function formatPrice(price: number): string {
  return `¥${price.toLocaleString('ja-JP')}`
}

export function isOldPrice(dateStr: string): boolean {
  const diffHours = dayjs().diff(dayjs(dateStr), 'hour')
  return diffHours > 24
}
