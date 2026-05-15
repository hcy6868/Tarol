import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { formatAmount, getAdminClient } from '@/lib/smsforwarder-payment'

export async function GET(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: '请先登录' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const orderId = searchParams.get('orderId')

  if (!orderId) {
    return NextResponse.json({ error: '缺少订单号' }, { status: 400 })
  }

  const adminClient = getAdminClient()
  const { data: order, error } = await adminClient
    .from('payment_orders')
    .select('id, tier, amount_cents, status, expires_at, paid_at')
    .eq('id', orderId)
    .eq('user_id', user.id)
    .maybeSingle()

  if (error) {
    return NextResponse.json({ error: '查询订单失败' }, { status: 500 })
  }

  if (!order) {
    return NextResponse.json({ error: '订单不存在' }, { status: 404 })
  }

  return NextResponse.json({
    orderId: order.id,
    tier: order.tier,
    amount: formatAmount(order.amount_cents),
    amountCents: order.amount_cents,
    status: order.status,
    expiresAt: order.expires_at,
    paidAt: order.paid_at,
  })
}
