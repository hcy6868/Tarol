import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { queryOrdersByTradeNo } from '@/lib/payment'

export async function POST(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user || !user.email) {
    return NextResponse.json({ error: '请先登录' }, { status: 401 })
  }

  const body = await request.json() as { code?: string }
  const code = body.code?.trim()

  if (!code) {
    return NextResponse.json({ error: '请输入订单号' }, { status: 400 })
  }

  const result = await queryOrdersByTradeNo(code)

  if (result.ec !== 200 || !result.data?.list?.length) {
    return NextResponse.json({ error: '未找到匹配的赞助订单' }, { status: 400 })
  }

  const order = result.data.list[0]

  const adminClient = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  // 检查订单号是否已被其他用户使用
  const { data: usedBy } = await adminClient.from('memberships')
    .select('user_id').eq('order_no', code).maybeSingle()
  if (usedBy && usedBy.user_id !== user.id) {
    return NextResponse.json({ error: '该订单已被其他账号使用' }, { status: 400 })
  }

  const amount = parseFloat(order.total_amount)
  const tier = amount === 20 ? 'max' : amount === 6 ? 'pro' : 'free'
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()

  const { error } = await adminClient.from('memberships').upsert(
    {
      user_id: user.id,
      order_no: code,
      status: 'active',
      tier,
      expires_at: expiresAt,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  )

  if (error) {
    return NextResponse.json({ error: '激活失败，请稍后重试' }, { status: 500 })
  }

  return NextResponse.json({ success: true, plan: order.plan_title })
}
