import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getAdminClient } from '@/lib/vmq'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user || !user.email) {
    return NextResponse.json({ error: '请先登录' }, { status: 401 })
  }

  const body = await request.json().catch(() => ({})) as { code?: string }
  const id = body.code?.trim()
  if (!id) return NextResponse.json({ error: '请输入订单号' }, { status: 400 })

  const admin = getAdminClient()
  const { data: order } = await admin
    .from('orders')
    .select('id, user_id, status, tier')
    .eq('id', id)
    .maybeSingle()

  if (!order) return NextResponse.json({ error: '订单不存在' }, { status: 404 })
  if (order.user_id !== user.id) {
    return NextResponse.json({ error: '订单不属于当前账号' }, { status: 403 })
  }
  if (order.status !== 'paid') {
    return NextResponse.json({ error: '订单未支付，请确认已完成付款' }, { status: 400 })
  }

  const { data: existing } = await admin
    .from('memberships')
    .select('order_no, status, tier, expires_at')
    .eq('user_id', user.id)
    .maybeSingle()

  if (existing && existing.order_no === id && existing.status === 'active') {
    return NextResponse.json({ success: true, plan: order.tier, alreadyActive: true })
  }

  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
  const now = new Date().toISOString()
  const { error } = await admin.from('memberships').upsert(
    {
      user_id: user.id,
      order_no: id,
      status: 'active',
      tier: order.tier,
      expires_at: expiresAt,
      updated_at: now,
    },
    { onConflict: 'user_id' }
  )

  if (error) {
    return NextResponse.json({ error: '激活失败，请稍后重试' }, { status: 500 })
  }

  return NextResponse.json({ success: true, plan: order.tier })
}
