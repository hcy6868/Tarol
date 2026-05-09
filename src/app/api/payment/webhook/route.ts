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

  const order = body?.data?.order as {
    out_trade_no: string
    total_amount?: string
    remark?: string
  } | undefined

  if (!order) {
    return NextResponse.json({ ec: 200, em: 'ok' })
  }

  const remark = order.remark ?? ''
  const emailMatch = remark.match(/([\w.%+-]+@[\w.-]+\.[a-z]{2,})/i)
  const userId = emailMatch?.[1]

  if (!userId) {
    return NextResponse.json({ ec: 200, em: 'ok, no email in remark' })
  }

  let matched: { id: string; email?: string } | undefined
  let page = 0
  const perPage = 100
  while (!matched) {
    const { data: users } = await getAdminClient().auth.admin.listUsers({ page, perPage })
    if (!users?.users?.length) break
    matched = users.users.find((u) => u.email === userId)
    page++
  }

  if (!matched) {
    return NextResponse.json({ ec: 200, em: 'ok, user not found' })
  }

  const amount = parseFloat(order.total_amount ?? '0')
  const tier = amount === 20 ? 'max' : amount === 6 ? 'pro' : 'free'
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()

  await getAdminClient().from('memberships').upsert(
    {
      user_id: matched.id,
      status: 'active',
      tier,
      expires_at: expiresAt,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  )

  return NextResponse.json({ ec: 200, em: 'ok' })
}
