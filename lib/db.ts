import Database from 'better-sqlite3'
import path from 'path'
import fs from 'fs'

const DB_PATH = path.join(process.cwd(), 'data', 'supermarket.db')

// Ensure data directory exists
const dataDir = path.join(process.cwd(), 'data')
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true })
}

let _db: Database.Database | null = null

export function getDb(): Database.Database {
  if (_db) return _db
  _db = new Database(DB_PATH)
  _db.pragma('journal_mode = WAL')
  _db.pragma('foreign_keys = ON')
  initSchema(_db)
  return _db
}

function initSchema(db: Database.Database) {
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
}

export interface Area {
  id: number
  name: string
  prefecture: string
}

export interface Supermarket {
  id: number
  area_id: number
  name: string
  address: string
  color: string
}

export interface Category {
  id: number
  name: string
  icon: string
  sort_order: number
}

export interface Product {
  id: number
  name: string
  category_id: number
  category_name: string
  category_icon: string
  unit: string
  sort_order: number
}

export interface PriceReport {
  id: number
  supermarket_id: number
  product_id: number
  price: number
  reported_at: string
  reporter_name: string
}

export interface LatestPrice {
  supermarket_id: number
  supermarket_name: string
  supermarket_color: string
  product_id: number
  product_name: string
  product_unit: string
  category_id: number
  category_name: string
  category_icon: string
  price: number
  reported_at: string
  reporter_name: string
}

export function getAreas(): Area[] {
  const db = getDb()
  return db.prepare('SELECT * FROM areas ORDER BY name').all() as Area[]
}

export function getAreaById(id: number): Area | undefined {
  const db = getDb()
  return db.prepare('SELECT * FROM areas WHERE id = ?').get(id) as Area | undefined
}

export function getSupermarketsByArea(areaId: number): Supermarket[] {
  const db = getDb()
  return db.prepare('SELECT * FROM supermarkets WHERE area_id = ? ORDER BY name').all(areaId) as Supermarket[]
}

export function getCategories(): Category[] {
  const db = getDb()
  return db.prepare('SELECT * FROM categories ORDER BY sort_order').all() as Category[]
}

export function getProducts(): Product[] {
  const db = getDb()
  return db.prepare(`
    SELECT p.*, c.name as category_name, c.icon as category_icon
    FROM products p
    JOIN categories c ON p.category_id = c.id
    ORDER BY c.sort_order, p.sort_order
  `).all() as Product[]
}

export function getLatestPricesForArea(areaId: number): LatestPrice[] {
  const db = getDb()
  // Get the latest price for each (supermarket, product) combination
  return db.prepare(`
    SELECT
      s.id as supermarket_id,
      s.name as supermarket_name,
      s.color as supermarket_color,
      p.id as product_id,
      p.name as product_name,
      p.unit as product_unit,
      c.id as category_id,
      c.name as category_name,
      c.icon as category_icon,
      pr.price,
      pr.reported_at,
      pr.reporter_name
    FROM price_reports pr
    JOIN supermarkets s ON pr.supermarket_id = s.id
    JOIN products p ON pr.product_id = p.id
    JOIN categories c ON p.category_id = c.id
    WHERE s.area_id = ?
      AND pr.id = (
        SELECT id FROM price_reports pr2
        WHERE pr2.supermarket_id = pr.supermarket_id
          AND pr2.product_id = pr.product_id
        ORDER BY pr2.reported_at DESC
        LIMIT 1
      )
    ORDER BY c.sort_order, p.sort_order, s.name
  `).all(areaId) as LatestPrice[]
}

export function insertPriceReport(
  supermarketId: number,
  productId: number,
  price: number,
  reporterName: string
): void {
  const db = getDb()
  db.prepare(`
    INSERT INTO price_reports (supermarket_id, product_id, price, reporter_name, reported_at)
    VALUES (?, ?, ?, ?, datetime('now', 'localtime'))
  `).run(supermarketId, productId, price, reporterName)
}

export function isSeeded(): boolean {
  const db = getDb()
  const count = (db.prepare('SELECT COUNT(*) as c FROM areas').get() as { c: number }).c
  return count > 0
}
