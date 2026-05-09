import { NextResponse } from 'next/server'
import { Pool } from 'pg'

export async function GET() {
  const ref = 'roahrzwmaxvedqqcicxt'
  const password = process.env.SUPABASE_SERVICE_ROLE_KEY!
  const pool = new Pool({
    host: `db.${ref}.supabase.co`,
    port: 5432,
    database: 'postgres',
    user: 'postgres',
    password,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 10000,
  })

  const results: string[] = []

  try {
    const check = await pool.query(
      `SELECT column_name FROM information_schema.columns WHERE table_name='memberships' AND column_name='order_no'`
    )
    if (check.rows.length === 0) {
      await pool.query(`ALTER TABLE memberships ADD COLUMN order_no text`)
      results.push('已添加 order_no 列')
    } else {
      results.push('order_no 列已存在')
    }

    await pool.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS idx_memberships_order_no ON memberships(order_no) WHERE order_no IS NOT NULL`
    )
    results.push('唯一索引已就绪')

    return NextResponse.json({ ok: true, results })
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 })
  } finally {
    await pool.end()
  }
}
