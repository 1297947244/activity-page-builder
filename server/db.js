import mysql from 'mysql2/promise'
import { fileURLToPath } from 'node:url'

// 本地开发从项目根目录 .env 读取 DATABASE_URL(已加入 .gitignore)
try {
  process.loadEnvFile(fileURLToPath(new URL('../.env', import.meta.url)))
} catch {
  /* .env 不存在时使用进程环境变量 */
}

const DATABASE_URL = process.env.DATABASE_URL
if (!DATABASE_URL) throw new Error('缺少环境变量 DATABASE_URL')

const url = new URL(DATABASE_URL)
const database = url.pathname.replace(/^\//, '') || 'activity_page_builder'
if (!/^[a-zA-Z0-9_]+$/.test(database)) {
  throw new Error('DATABASE_URL 中的数据库名非法')
}

const baseConfig = {
  host: url.hostname,
  port: Number(url.port || 3306),
  user: decodeURIComponent(url.username),
  password: decodeURIComponent(url.password),
  charset: 'utf8mb4',
}

const pool = mysql.createPool({
  ...baseConfig,
  database,
  waitForConnections: true,
  connectionLimit: 10,
})

export async function initDb() {
  const conn = await mysql.createConnection(baseConfig)
  try {
    await conn.query(
      `CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
    )
  } finally {
    await conn.end()
  }
  await pool.query(`
    CREATE TABLE IF NOT EXISTS pages (
      id VARCHAR(64) NOT NULL,
      schema_json JSON NOT NULL,
      created_at BIGINT NOT NULL,
      updated_at BIGINT NOT NULL,
      build_built_at BIGINT NULL,
      build_url VARCHAR(255) NULL,
      build_size INT NULL,
      PRIMARY KEY (id),
      KEY idx_created_at (created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `)
}

function rowToPage(row) {
  const schema = typeof row.schema_json === 'string' ? JSON.parse(row.schema_json) : row.schema_json
  const build =
    row.build_built_at == null
      ? null
      : {
          builtAt: Number(row.build_built_at),
          url: row.build_url,
          size: Number(row.build_size),
        }
  return {
    id: row.id,
    schema,
    createdAt: Number(row.created_at),
    updatedAt: Number(row.updated_at),
    build,
  }
}

export async function countPages() {
  const [rows] = await pool.query('SELECT COUNT(*) AS total FROM pages')
  return Number(rows[0].total)
}

export async function listPages() {
  const [rows] = await pool.query(
    'SELECT * FROM pages ORDER BY created_at DESC, id DESC',
  )
  return rows.map(rowToPage)
}

export async function getPage(id) {
  const [rows] = await pool.query('SELECT * FROM pages WHERE id = ?', [id])
  return rows.length ? rowToPage(rows[0]) : null
}

export async function insertPage(page) {
  const build = page.build ?? null
  await pool.query(
    `INSERT INTO pages (id, schema_json, created_at, updated_at, build_built_at, build_url, build_size)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      page.id,
      JSON.stringify(page.schema),
      page.createdAt,
      page.updatedAt,
      build?.builtAt ?? null,
      build?.url ?? null,
      build?.size ?? null,
    ],
  )
}

export async function updatePageSchema(id, schema, updatedAt) {
  const [result] = await pool.query(
    'UPDATE pages SET schema_json = ?, updated_at = ? WHERE id = ?',
    [JSON.stringify(schema), updatedAt, id],
  )
  return result.affectedRows > 0
}

export async function updatePageBuild(id, build) {
  const [result] = await pool.query(
    'UPDATE pages SET build_built_at = ?, build_url = ?, build_size = ? WHERE id = ?',
    [build.builtAt, build.url, build.size, id],
  )
  return result.affectedRows > 0
}

export async function deletePage(id) {
  const [result] = await pool.query('DELETE FROM pages WHERE id = ?', [id])
  return result.affectedRows > 0
}
