import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import {
  PAYMENT_ORDER_TTL_MINUTES,
  PAYMENT_TIERS,
  formatAmount,
  getAdminClient,
  getPaymentTier,
} from '@/lib/smsforwarder-payment'

function randomTailCents() {
  return Math.floor(Math.random() * 99) + 1
}

export async function POST(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: '请先登录' }, { status: 401 })
  }

  const body = await request.json().catch(() => ({})) as { tier?: unknown }
  const tier = getPaymentTier(body.tier)

  if (!tier) {
    return NextResponse.json({ error: '会员类型无效' }, { status: 400 })
  }

  const adminClient = getAdminClient()
  const baseAmountCents = PAYMENT_TIERS[tier].baseAmountCents
  const expiresAt = new Date(Date.now() + PAYMENT_ORDER_TTL_MINUTES * 60 * 1000).toISOString()

  let amountCents = baseAmountCents + randomTailCents()

  for (let attempt = 0; attempt < 12; attempt += 1) {
    const { data: existing, error: existingError } = await adminClient
      .from('payment_orders')
      .select('id')
      .eq('status', 'pending')
      .eq('amount_cents', amountCents)
      .gt('expires_at', new Date().toISOString())
      .limit(1)

    if (existingError) {
      return NextResponse.json({ error: '创建订单失败' }, { status: 500 })
    }

    if (!existing?.length) break
    amountCents = baseAmountCents + randomTailCents()
  }

  const { data: order, error } = await adminClient
    .from('payment_orders')
    .insert({
      user_id: user.id,
      tier,
      base_amount_cents: baseAmountCents,
      amount_cents: amountCents,
      status: 'pending',
      expires_at: expiresAt,
    })
    .select('id, tier, amount_cents, expires_at, status')
    .single()

  if (error || !order) {
    return NextResponse.json({ error: '创建订单失败' }, { status: 500 })
  }

  return NextResponse.json({
    orderId: order.id,
    tier: order.tier,
    amount: formatAmount(order.amount_cents),
    amountCents: order.amount_cents,
    expiresAt: order.expires_at,
    status: order.status,
    qr: {
      wechat: '/qr/wechat.png',
      alipay: '/qr/alipay.png',
    },
  })
}
