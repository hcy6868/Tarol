import { NextResponse } from 'next/server'
import { getAdminClient, type PayType } from '@/lib/vmq'

export const dynamic = 'force-dynamic'

const TOKEN = process.env.PAYMENT_NOTIFY_TOKEN ?? ''

function pickFirstNumber(s: string): number | null {
  const m = s.match(/(\d+(?:\.\d+)?)/)
  return m ? parseFloat(m[1]) : null
}

async function readPayload(request: Request): Promise<Record<string, unknown>> {
  const ct = request.headers.get('content-type') ?? ''
  if (ct.includes('application/json')) {
    return await request.json().catch(() => ({}))
  }
  if (ct.includes('application/x-www-form-urlencoded') || ct.includes('multipart/form-data')) {
    const form = await request.formData()
    const obj: Record<string, string> = {}
    form.forEach((v, k) => { obj[k] = v.toString() })
    return obj
  }
  // 兜底：纯文本也试试 JSON
  const text = await request.text()
  try { return JSON.parse(text) } catch { return { raw: text } }
}

async function handle(request: Request) {
  if (!TOKEN) {
    console.error('[notify] PAYMENT_NOTIFY_TOKEN 未配置')
    return NextResponse.json({ ok: false, msg: '服务未配置' }, { status: 500 })
  }

  const url = new URL(request.url)
  const tokenFromQuery = url.searchParams.get('token')
  const payload = await readPayload(request)
  const tokenFromBody = typeof payload.token === 'string' ? payload.token : null
  const provided = tokenFromQuery || tokenFromBody

  if (provided !== TOKEN) {
    console.warn('[notify] token 校验失败')
    return NextResponse.json({ ok: false, msg: 'token 错误' }, { status: 401 })
  }

  // 支持三种字段名：amount / price / money
  const rawAmount = payload.amount ?? payload.price ?? payload.money
  let amount: number | null = null
  if (typeof rawAmount === 'number') amount = rawAmount
  else if (typeof rawAmount === 'string') amount = pickFirstNumber(rawAmount)

  if (amount == null || !Number.isFinite(amount) || amount <= 0) {
    console.warn('[notify] 金额解析失败:', rawAmount)
    return NextResponse.json({ ok: false, msg: '金额无效' }, { status: 400 })
  }
  amount = Math.round(amount * 100) / 100

  const rawType = payload.type ?? url.searchParams.get('type')
  const type = Number(rawType) as PayType
  if (type !== 1 && type !== 2) {
    console.warn('[notify] type 错误:', rawType)
    return NextResponse.json({ ok: false, msg: 'type 错误（必须为 1=支付宝 或 2=微信）' }, { status: 400 })
  }

  const admin = getAdminClient()
  const { data: order } = await admin
    .from('orders')
    .select('id, user_id, tier, status')
    .eq('type', type)
    .eq('real_price', amount)
    .eq('status', 'pending')
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle()

  if (!order) {
    console.log('[notify] 未匹配到订单:', { type, amount })
    return NextResponse.json({ ok: true, matched: false, msg: '无匹配订单' })
  }

  const now = new Date().toISOString()
  const { error: updateErr } = await admin
    .from('orders')
    .update({ status: 'paid', paid_at: now })
    .eq('id', order.id)
    .eq('status', 'pending')

  if (updateErr) {
    console.error('[notify] 更新订单失败:', updateErr)
    return NextResponse.json({ ok: false, msg: '更新订单失败' }, { status: 500 })
  }

  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
  const { error: upsertErr } = await admin.from('memberships').upsert(
    {
      user_id: order.user_id,
      order_no: order.id,
      status: 'active',
      tier: order.tier,
      expires_at: expiresAt,
      updated_at: now,
    },
    { onConflict: 'user_id' }
  )

  if (upsertErr) {
    const { data: existing } = await admin.from('memberships')
      .select('user_id').eq('user_id', order.user_id).maybeSingle()
    if (existing) {
      await admin.from('memberships').update({
        status: 'active', tier: order.tier, order_no: order.id,
        expires_at: expiresAt, updated_at: now,
      }).eq('user_id', order.user_id)
    } else {
      await admin.from('memberships').insert({
        user_id: order.user_id, order_no: order.id,
        status: 'active', tier: order.tier,
        expires_at: expiresAt, updated_at: now,
      })
    }
  }

  console.log('[notify] 激活成功:', order.id, order.user_id, order.tier)
  return NextResponse.json({ ok: true, matched: true, orderId: order.id })
}

export async function POST(request: Request) {
  return handle(request)
}

export async function GET(request: Request) {
  return handle(request)
}
