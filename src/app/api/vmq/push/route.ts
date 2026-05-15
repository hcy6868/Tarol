import { NextResponse } from 'next/server'
import { verifyPush, getAdminClient, type PayType } from '@/lib/vmq'

export const dynamic = 'force-dynamic'

async function handle(t: string | null, typeStr: string | null, price: string | null, sign: string | null) {
  if (!t || !typeStr || !price || !sign) {
    return NextResponse.json({ code: -1, msg: '参数缺失' })
  }
  const type = Number(typeStr) as PayType
  if (type !== 1 && type !== 2) {
    return NextResponse.json({ code: -1, msg: 'type 错误' })
  }
  if (!verifyPush(t, type, price, sign)) {
    return NextResponse.json({ code: -1, msg: '签名错误' })
  }

  const admin = getAdminClient()
  const { data: order } = await admin
    .from('orders')
    .select('id, user_id, tier')
    .eq('type', type)
    .eq('real_price', price)
    .eq('status', 'pending')
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle()

  if (!order) {
    return NextResponse.json({ code: 0, msg: '未匹配订单' })
  }

  const now = new Date().toISOString()
  const { error: updateErr } = await admin
    .from('orders')
    .update({ status: 'paid', paid_at: now })
    .eq('id', order.id)
    .eq('status', 'pending')

  if (updateErr) {
    return NextResponse.json({ code: 0, msg: '更新订单失败' })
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

  return NextResponse.json({ code: 1, msg: '匹配成功' })
}

export async function GET(request: Request) {
  const url = new URL(request.url)
  return handle(
    url.searchParams.get('t'),
    url.searchParams.get('type'),
    url.searchParams.get('price'),
    url.searchParams.get('sign')
  )
}

export async function POST(request: Request) {
  const ct = request.headers.get('content-type') ?? ''
  let t: string | null = null
  let type: string | null = null
  let price: string | null = null
  let sign: string | null = null
  if (ct.includes('application/json')) {
    const body = await request.json().catch(() => ({})) as Record<string, string>
    t = body.t ?? null
    type = body.type?.toString() ?? null
    price = body.price ?? null
    sign = body.sign ?? null
  } else {
    const form = await request.formData()
    t = form.get('t')?.toString() ?? null
    type = form.get('type')?.toString() ?? null
    price = form.get('price')?.toString() ?? null
    sign = form.get('sign')?.toString() ?? null
  }
  return handle(t, type, price, sign)
}
