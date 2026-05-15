import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getAdminClient } from '@/lib/vmq'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const url = new URL(request.url)
  const id = url.searchParams.get('id')
  if (!id) return NextResponse.json({ error: '缺少订单号' }, { status: 400 })

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: '请先登录' }, { status: 401 })

  const admin = getAdminClient()
  const { data: order } = await admin
    .from('orders')
    .select('id, user_id, status, tier, real_price, type, created_at, paid_at')
    .eq('id', id)
    .maybeSingle()

  if (!order) return NextResponse.json({ error: '订单不存在' }, { status: 404 })
  if (order.user_id !== user.id) return NextResponse.json({ error: '订单不属于当前用户' }, { status: 403 })

  return NextResponse.json({
    id: order.id,
    status: order.status,
    tier: order.tier,
    realPrice: order.real_price,
    type: order.type,
    createdAt: order.created_at,
    paidAt: order.paid_at,
  })
}
