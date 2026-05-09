import { NextResponse } from 'next/server'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'

function getAdminClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

export async function POST(request: Request) {
  const body = await request.json()
  console.log('[webhook] received:', JSON.stringify(body).slice(0, 500))

  // Afdian webhook: { ec: 200, data: { order: { ... } } }
  // 也兼容直接传 order 字段的格式
  const order = body?.data?.order || body?.order
  if (!order) {
    console.log('[webhook] no order found')
    return NextResponse.json({ ec: 200, em: 'ok' })
  }

  const remark = (order.remark ?? '').trim()
  const emailMatch = remark.match(/([\w.%+-]+@[\w.-]+\.[a-z]{2,})/i)
  const userEmail = emailMatch?.[1]

  if (!userEmail) {
    console.log('[webhook] no email in remark:', remark)
    return NextResponse.json({ ec: 200, em: 'ok, no email in remark' })
  }

  // 先尝试直接按邮箱查找（大小写不敏感）
  const { data: userByEmail } = await getAdminClient().auth.admin.listUsers({ page: 0, perPage: 1 })
  let matched = userByEmail?.users?.find(
    (u) => u.email?.toLowerCase() === userEmail.toLowerCase()
  )

  // 如果第一页没找到，翻页查
  if (!matched) {
    let page = 1
    const perPage = 100
    while (!matched) {
      const { data: users } = await getAdminClient().auth.admin.listUsers({ page, perPage })
      if (!users?.users?.length) break
      matched = users.users.find(
        (u) => u.email?.toLowerCase() === userEmail.toLowerCase()
      )
      page++
    }
  }

  if (!matched) {
    console.log('[webhook] user not found for email:', userEmail)
    return NextResponse.json({ ec: 200, em: 'ok, user not found' })
  }

  const amount = parseFloat(order.total_amount ?? '0')
  const tier = amount === 20 ? 'max' : amount === 6 ? 'pro' : 'free'
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()

  const { error: upsertError } = await getAdminClient().from('memberships').upsert(
    {
      user_id: matched.id,
      status: 'active',
      tier,
      expires_at: expiresAt,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  )

  // 如果 onConflict 不生效（表可能没有 user_id 唯一约束），fallback 到 update
  if (upsertError) {
    const { data: existing } = await getAdminClient().from('memberships')
      .select('user_id').eq('user_id', matched.id).maybeSingle()
    if (existing) {
      await getAdminClient().from('memberships')
        .update({ status: 'active', tier, expires_at: expiresAt, updated_at: new Date().toISOString() })
        .eq('user_id', matched.id)
    } else {
      await getAdminClient().from('memberships')
        .insert({ user_id: matched.id, status: 'active', tier, expires_at: expiresAt, updated_at: new Date().toISOString() })
    }
  }

  console.log('[webhook] activated:', matched.id, '→', tier)
  return NextResponse.json({ ec: 200, em: 'ok' })
}
