import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getAdminClient } from '@/lib/smsforwarder-payment'

export async function POST(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: '请先登录' }, { status: 401 })
  }

  const body = await request.json().catch(() => ({})) as { code?: unknown }
  const code = String(body.code ?? '').trim()

  if (!code) {
    return NextResponse.json({ error: '请输入兑换码' }, { status: 400 })
  }

  const adminClient = getAdminClient()
  const { data, error } = await adminClient.rpc('redeem_activation_code', {
    p_code: code,
    p_user_id: user.id,
  })

  if (error) {
    console.error('redeem_activation_code failed', error)
    return NextResponse.json({ error: '兑换失败，请稍后重试' }, { status: 500 })
  }

  const result = Array.isArray(data) ? data[0] : data

  if (!result?.success) {
    return NextResponse.json({ error: result?.error || '兑换码无效' }, { status: 400 })
  }

  return NextResponse.json({
    success: true,
    tier: result.tier,
    expiresAt: result.expires_at,
  })
}
