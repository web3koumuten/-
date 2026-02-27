import Database from 'better-sqlite3'
import path from 'path'
import fs from 'fs'

const DB_PATH = path.join(process.cwd(), 'data', 'supermarket.db')
const dataDir = path.join(process.cwd(), 'data')
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true })

const db = new Database(DB_PATH)
db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

// Initialize schema
db.exec(`
  CREATE TABLE IF NOT EXISTS areas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    prefecture TEXT NOT NULL DEFAULT '東京都'
  );
  CREATE TABLE IF NOT EXISTS supermarkets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    area_id INTEGER NOT NULL REFERENCES areas(id),
    name TEXT NOT NULL,
    address TEXT NOT NULL DEFAULT '',
    color TEXT NOT NULL DEFAULT '#6366f1'
  );
  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    icon TEXT NOT NULL DEFAULT '🛒',
    sort_order INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category_id INTEGER NOT NULL REFERENCES categories(id),
    unit TEXT NOT NULL DEFAULT '個',
    sort_order INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS price_reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    supermarket_id INTEGER NOT NULL REFERENCES supermarkets(id),
    product_id INTEGER NOT NULL REFERENCES products(id),
    price INTEGER NOT NULL,
    reported_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
    reporter_name TEXT NOT NULL DEFAULT '匿名'
  );
  CREATE INDEX IF NOT EXISTS idx_price_reports_supermarket_product
    ON price_reports(supermarket_id, product_id, reported_at DESC);
`)

// Clear existing data
db.exec(`
  DELETE FROM price_reports;
  DELETE FROM products;
  DELETE FROM categories;
  DELETE FROM supermarkets;
  DELETE FROM areas;
`)

// Insert areas
const areas = [
  { name: '渋谷区', prefecture: '東京都' },
  { name: '新宿区', prefecture: '東京都' },
  { name: '世田谷区', prefecture: '東京都' },
  { name: '目黒区', prefecture: '東京都' },
  { name: '杉並区', prefecture: '東京都' },
  { name: '練馬区', prefecture: '東京都' },
  { name: '江東区', prefecture: '東京都' },
  { name: '横浜市', prefecture: '神奈川県' },
  { name: '川崎市', prefecture: '神奈川県' },
  { name: 'さいたま市', prefecture: '埼玉県' },
  { name: '盛岡市', prefecture: '岩手県' },
]

const insertArea = db.prepare('INSERT INTO areas (name, prefecture) VALUES (?, ?)')
const areaIds: Record<string, number> = {}
for (const area of areas) {
  const result = insertArea.run(area.name, area.prefecture)
  areaIds[area.name] = result.lastInsertRowid as number
}

// Supermarket chains with colors
const supermarketData: Record<string, { name: string; color: string; address: string }[]> = {
  '渋谷区': [
    { name: 'マルエツ 渋谷店', color: '#dc2626', address: '渋谷区渋谷1-1-1' },
    { name: 'オオゼキ 渋谷店', color: '#2563eb', address: '渋谷区道玄坂2-2-2' },
    { name: 'サミット 代官山店', color: '#16a34a', address: '渋谷区代官山町3-3-3' },
  ],
  '新宿区': [
    { name: 'イトーヨーカドー 新宿店', color: '#dc2626', address: '新宿区新宿3-1-1' },
    { name: 'マルエツ 新宿店', color: '#ea580c', address: '新宿区西新宿2-2-2' },
    { name: 'OK スーパー 新宿店', color: '#7c3aed', address: '新宿区高田馬場1-3-3' },
  ],
  '世田谷区': [
    { name: 'オオゼキ 三軒茶屋店', color: '#2563eb', address: '世田谷区太子堂1-1-1' },
    { name: 'サミット 経堂店', color: '#16a34a', address: '世田谷区経堂2-2-2' },
    { name: 'マルエツ 下北沢店', color: '#ea580c', address: '世田谷区代沢3-3-3' },
    { name: 'トレッサ横浜 二子玉川店', color: '#db2777', address: '世田谷区玉川4-4-4' },
  ],
  '目黒区': [
    { name: 'クイーンズ伊勢丹 中目黒店', color: '#b91c1c', address: '目黒区上目黒1-1-1' },
    { name: 'サミット 学芸大学店', color: '#16a34a', address: '目黒区鷹番2-2-2' },
    { name: 'マルエツ 目黒店', color: '#ea580c', address: '目黒区目黒3-3-3' },
  ],
  '杉並区': [
    { name: 'イトーヨーカドー 荻窪店', color: '#dc2626', address: '杉並区上荻1-1-1' },
    { name: 'サミット 高円寺店', color: '#16a34a', address: '杉並区高円寺南2-2-2' },
    { name: 'OK スーパー 阿佐ヶ谷店', color: '#7c3aed', address: '杉並区阿佐谷南3-3-3' },
  ],
  '練馬区': [
    { name: 'イオン 練馬店', color: '#dc2626', address: '練馬区練馬1-1-1' },
    { name: 'マルエツ 石神井店', color: '#ea580c', address: '練馬区石神井町2-2-2' },
    { name: 'OK スーパー 練馬店', color: '#7c3aed', address: '練馬区豊玉南3-3-3' },
  ],
  '江東区': [
    { name: 'イオン 亀戸店', color: '#dc2626', address: '江東区亀戸1-1-1' },
    { name: 'マルエツ 豊洲店', color: '#ea580c', address: '江東区豊洲2-2-2' },
    { name: 'ヨークマート 木場店', color: '#2563eb', address: '江東区木場3-3-3' },
  ],
  '横浜市': [
    { name: 'イオン 横浜店', color: '#dc2626', address: '横浜市中区山下町1-1-1' },
    { name: 'マルエツ 関内店', color: '#ea580c', address: '横浜市中区太田町2-2-2' },
    { name: 'ヨークマート 港北店', color: '#2563eb', address: '横浜市港北区新横浜3-3-3' },
  ],
  '川崎市': [
    { name: 'イトーヨーカドー 川崎店', color: '#dc2626', address: '川崎市川崎区砂子1-1-1' },
    { name: 'マルエツ 溝の口店', color: '#ea580c', address: '川崎市高津区溝口2-2-2' },
    { name: 'OK スーパー 武蔵小杉店', color: '#7c3aed', address: '川崎市中原区小杉3-3-3' },
  ],
  'さいたま市': [
    { name: 'イオン 大宮店', color: '#dc2626', address: 'さいたま市大宮区桜木町1-1-1' },
    { name: 'マルエツ 浦和店', color: '#ea580c', address: 'さいたま市浦和区仲町2-2-2' },
    { name: 'OK スーパー 与野店', color: '#7c3aed', address: 'さいたま市中央区本町3-3-3' },
  ],
  '盛岡市': [
    { name: 'イオン 盛岡店', color: '#dc2626', address: '盛岡市前潟4-1-1' },
    { name: 'マイヤ 盛岡店', color: '#0369a1', address: '盛岡市大通1-2-3' },
    { name: 'ユニバース 盛岡南店', color: '#16a34a', address: '盛岡市永井10-1-1' },
    { name: 'ベルフ 厨川店', color: '#b45309', address: '盛岡市厨川1-3-5' },
  ],
}

const insertSupermarket = db.prepare('INSERT INTO supermarkets (area_id, name, address, color) VALUES (?, ?, ?, ?)')
const supermarketIds: Record<string, number> = {}

for (const [areaName, stores] of Object.entries(supermarketData)) {
  const areaId = areaIds[areaName]
  for (const store of stores) {
    const result = insertSupermarket.run(areaId, store.name, store.address, store.color)
    supermarketIds[`${areaName}:${store.name}`] = result.lastInsertRowid as number
  }
}

// Categories
const categories = [
  { name: '野菜・果物', icon: '🥦', sort_order: 1 },
  { name: '肉・魚', icon: '🥩', sort_order: 2 },
  { name: '乳製品・卵', icon: '🥛', sort_order: 3 },
  { name: 'パン・麺・米', icon: '🍞', sort_order: 4 },
  { name: '豆腐・納豆・加工食品', icon: '🫘', sort_order: 5 },
  { name: '調味料・油', icon: '🧂', sort_order: 6 },
  { name: '飲料・その他', icon: '🧃', sort_order: 7 },
]

const insertCategory = db.prepare('INSERT INTO categories (name, icon, sort_order) VALUES (?, ?, ?)')
const categoryIds: Record<string, number> = {}
for (const cat of categories) {
  const result = insertCategory.run(cat.name, cat.icon, cat.sort_order)
  categoryIds[cat.name] = result.lastInsertRowid as number
}

// Products
const products = [
  // 野菜・果物
  { name: 'キャベツ（1玉）', category: '野菜・果物', unit: '玉', sort_order: 1 },
  { name: '玉ねぎ（1袋3個）', category: '野菜・果物', unit: '袋', sort_order: 2 },
  { name: 'にんじん（1袋3本）', category: '野菜・果物', unit: '袋', sort_order: 3 },
  { name: 'じゃがいも（1袋5個）', category: '野菜・果物', unit: '袋', sort_order: 4 },
  { name: 'トマト（1個）', category: '野菜・果物', unit: '個', sort_order: 5 },
  { name: 'きゅうり（3本）', category: '野菜・果物', unit: '袋', sort_order: 6 },
  { name: 'ほうれん草（1束）', category: '野菜・果物', unit: '束', sort_order: 7 },
  { name: 'もやし（1袋）', category: '野菜・果物', unit: '袋', sort_order: 8 },
  { name: 'バナナ（1房）', category: '野菜・果物', unit: '房', sort_order: 9 },
  { name: 'りんご（1個）', category: '野菜・果物', unit: '個', sort_order: 10 },
  // 肉・魚
  { name: '鶏むね肉（100g）', category: '肉・魚', unit: '100g', sort_order: 1 },
  { name: '鶏もも肉（100g）', category: '肉・魚', unit: '100g', sort_order: 2 },
  { name: '豚バラ肉（100g）', category: '肉・魚', unit: '100g', sort_order: 3 },
  { name: '豚こま切れ（100g）', category: '肉・魚', unit: '100g', sort_order: 4 },
  { name: '牛こま切れ（100g）', category: '肉・魚', unit: '100g', sort_order: 5 },
  { name: 'サーモン（1切）', category: '肉・魚', unit: '切', sort_order: 6 },
  { name: 'ぶり（1切）', category: '肉・魚', unit: '切', sort_order: 7 },
  // 乳製品・卵
  { name: '牛乳（1L）', category: '乳製品・卵', unit: '本', sort_order: 1 },
  { name: '卵（10個パック）', category: '乳製品・卵', unit: 'パック', sort_order: 2 },
  { name: 'バター（200g）', category: '乳製品・卵', unit: '個', sort_order: 3 },
  { name: 'ヨーグルト（400g）', category: '乳製品・卵', unit: '個', sort_order: 4 },
  { name: '豆乳（1L）', category: '乳製品・卵', unit: '本', sort_order: 5 },
  // パン・麺・米
  { name: '食パン（6枚切1斤）', category: 'パン・麺・米', unit: '斤', sort_order: 1 },
  { name: '精白米（5kg）', category: 'パン・麺・米', unit: '袋', sort_order: 2 },
  { name: 'スパゲッティ（500g）', category: 'パン・麺・米', unit: '袋', sort_order: 3 },
  { name: 'うどん（5玉）', category: 'パン・麺・米', unit: '袋', sort_order: 4 },
  // 豆腐・納豆・加工食品
  { name: '豆腐（1丁）', category: '豆腐・納豆・加工食品', unit: '丁', sort_order: 1 },
  { name: '納豆（3パック）', category: '豆腐・納豆・加工食品', unit: 'パック', sort_order: 2 },
  { name: 'こんにゃく（1枚）', category: '豆腐・納豆・加工食品', unit: '枚', sort_order: 3 },
  { name: 'ウインナー（1袋）', category: '豆腐・納豆・加工食品', unit: '袋', sort_order: 4 },
  // 調味料・油
  { name: '醤油（1L）', category: '調味料・油', unit: '本', sort_order: 1 },
  { name: 'サラダ油（1L）', category: '調味料・油', unit: '本', sort_order: 2 },
  { name: 'みりん（500ml）', category: '調味料・油', unit: '本', sort_order: 3 },
  // 飲料・その他
  { name: 'お茶（2Lペットボトル）', category: '飲料・その他', unit: '本', sort_order: 1 },
  { name: '野菜ジュース（200ml×6）', category: '飲料・その他', unit: 'パック', sort_order: 2 },
]

const insertProduct = db.prepare('INSERT INTO products (name, category_id, unit, sort_order) VALUES (?, ?, ?, ?)')
const productIds: Record<string, number> = {}
for (const product of products) {
  const result = insertProduct.run(product.name, categoryIds[product.category], product.unit, product.sort_order)
  productIds[product.name] = result.lastInsertRowid as number
}

// Price data - realistic prices for Tokyo supermarkets
// Base prices (円)
const basePrices: Record<string, number> = {
  'キャベツ（1玉）': 198,
  '玉ねぎ（1袋3個）': 198,
  'にんじん（1袋3本）': 158,
  'じゃがいも（1袋5個）': 298,
  'トマト（1個）': 108,
  'きゅうり（3本）': 168,
  'ほうれん草（1束）': 158,
  'もやし（1袋）': 38,
  'バナナ（1房）': 198,
  'りんご（1個）': 148,
  '鶏むね肉（100g）': 68,
  '鶏もも肉（100g）': 98,
  '豚バラ肉（100g）': 178,
  '豚こま切れ（100g）': 128,
  '牛こま切れ（100g）': 248,
  'サーモン（1切）': 198,
  'ぶり（1切）': 178,
  '牛乳（1L）': 218,
  '卵（10個パック）': 228,
  'バター（200g）': 498,
  'ヨーグルト（400g）': 168,
  '豆乳（1L）': 198,
  '食パン（6枚切1斤）': 178,
  '精白米（5kg）': 1980,
  'スパゲッティ（500g）': 198,
  'うどん（5玉）': 178,
  '豆腐（1丁）': 68,
  '納豆（3パック）': 108,
  'こんにゃく（1枚）': 68,
  'ウインナー（1袋）': 278,
  '醤油（1L）': 298,
  'サラダ油（1L）': 398,
  'みりん（500ml）': 248,
  'お茶（2Lペットボトル）': 128,
  '野菜ジュース（200ml×6）': 498,
}

// Price modifiers for different store chains (multiplier)
const storeModifiers: Record<string, number> = {
  'マルエツ': 1.0,
  'イトーヨーカドー': 1.02,
  'オオゼキ': 0.95,
  'サミット': 0.98,
  'イオン': 0.97,
  'OK スーパー': 0.88,
  'クイーンズ伊勢丹': 1.15,
  'ヨークマート': 1.0,
  'トレッサ横浜': 1.05,
  'マイヤ': 0.96,
  'ユニバース': 0.94,
  'ベルフ': 0.92,
}

function getModifier(storeName: string): number {
  for (const [chain, mod] of Object.entries(storeModifiers)) {
    if (storeName.includes(chain)) return mod
  }
  return 1.0
}

function randomVariance(base: number): number {
  // ±15% variance
  const variance = (Math.random() - 0.5) * 0.3
  return Math.round(base * (1 + variance) / 10) * 10
}

function randomMinutesAgo(maxHours: number): string {
  const minutesAgo = Math.floor(Math.random() * maxHours * 60)
  const date = new Date()
  date.setMinutes(date.getMinutes() - minutesAgo)
  // Format as SQLite datetime
  const pad = (n: number) => n.toString().padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

const reporters = ['田中さん', '佐藤さん', '鈴木さん', '山田さん', '伊藤さん', '渡辺さん', '匿名', '匿名', '匿名']

const insertPrice = db.prepare(
  'INSERT INTO price_reports (supermarket_id, product_id, price, reported_at, reporter_name) VALUES (?, ?, ?, ?, ?)'
)

// Generate prices for all supermarkets and products
for (const [areaName, stores] of Object.entries(supermarketData)) {
  for (const store of stores) {
    const supermarketId = supermarketIds[`${areaName}:${store.name}`]
    const modifier = getModifier(store.name)

    for (const [productName, basePrice] of Object.entries(basePrices)) {
      const productId = productIds[productName]
      if (!productId) continue

      // Some stores don't carry all products (30% chance of missing)
      if (Math.random() < 0.15) continue

      const price = randomVariance(basePrice * modifier)
      const reportedAt = randomMinutesAgo(48)
      const reporter = reporters[Math.floor(Math.random() * reporters.length)]

      insertPrice.run(supermarketId, productId, price, reportedAt, reporter)
    }
  }
}

console.log('Seed data inserted successfully!')
console.log(`Areas: ${areas.length}`)
console.log(`Categories: ${categories.length}`)
console.log(`Products: ${products.length}`)

db.close()
