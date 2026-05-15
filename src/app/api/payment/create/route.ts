import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { genOrderId, getAdminClient, pickRealPrice, type PayType } from '@/lib/vmq'
import { TIER_PRICE } from '@/lib/payment'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user || !user.email) {
    return NextResponse.json({ error: '请先登录' }, { status: 401 })
  }

  const body = await request.json().catch(() => ({})) as { tier?: string; type?: number }
  const tier = body.tier
  const type = Number(body.type) as PayType

  if (tier !== 'pro' && tier !== 'max') {
    return NextResponse.json({ error: '套餐不存在' }, { status: 400 })
  }
  if (type !== 1 && type !== 2) {
    return NextResponse.json({ error: '支付方式错误' }, { status: 400 })
  }

  const basePrice = TIER_PRICE[tier]
  const realPrice = await pickRealPrice(basePrice, type)
  if (realPrice == null) {
    return NextResponse.json({ error: '当前下单太多，请稍后再试' }, { status: 503 })
  }

  const id = genOrderId()
  const admin = getAdminClient()
  const { error } = await admin.from('orders').insert({
    id,
    user_id: user.id,
    email: user.email,
    tier,
    type,
    base_price: basePrice,
    real_price: realPrice,
    status: 'pending',
  })

  if (error) {
    return NextResponse.json({ error: '创建订单失败，请重试' }, { status: 500 })
  }

  return NextResponse.json({
    orderId: id,
    realPrice,
    type,
    tier,
  })
}
