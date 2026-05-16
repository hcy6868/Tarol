import { NextResponse } from 'next/server'
import {
  addOneMonth,
  formatAmount,
  getAdminClient,
  isOutgoingPaymentNotification,
  normalizeSmsForwarderPayload,
  parsePaidAmountCents,
} from '@/lib/smsforwarder-payment'

export const runtime = 'nodejs'

export async function POST(request: Request) {
  const url = new URL(request.url)
  const body = await request.json().catch(() => null) as Record<string, unknown> | null

  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'invalid payload' }, { status: 400 })
  }

  const payload = normalizeSmsForwarderPayload(body)
  const expectedToken = process.env.SMSFORWARDER_TOKEN
  const requestToken =
    payload.token ||
    url.searchParams.get('token') ||
    url.searchParams.get('key') ||
    request.headers.get('x-smsforwarder-token') ||
    request.headers.get('x-token') ||
    request.headers.get('authorization')?.replace(/^Bearer\s+/i, '')

  if (!expectedToken || requestToken !== expectedToken) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  if (isOutgoingPaymentNotification(payload.combinedText)) {
    return NextResponse.json({ ok: true, ignored: 'outgoing_payment_notification' })
  }

  const amountCents = parsePaidAmountCents(payload.combinedText)

  if (!amountCents) {
    return NextResponse.json({ ok: true, ignored: 'amount_not_found' })
  }

  const adminClient = getAdminClient()
  const now = new Date().toISOString()

  const { data: orders, error: orderError } = await adminClient
    .from('payment_orders')
    .select('id, user_id, tier, amount_cents, status, expires_at')
    .eq('status', 'pending')
    .eq('amount_cents', amountCents)
    .gt('expires_at', now)
    .order('created_at', { ascending: true })
    .limit(2)

  if (orderError) {
    return NextResponse.json({ error: 'order query failed' }, { status: 500 })
  }

  if (!orders?.length) {
    return NextResponse.json({
      ok: true,
      ignored: 'order_not_found',
      amount: formatAmount(amountCents),
    })
  }

  if (orders.length > 1) {
    return NextResponse.json({
      ok: false,
      error: 'ambiguous_amount',
      amount: formatAmount(amountCents),
    }, { status: 409 })
  }

  const order = orders[0]
  const paidAt = new Date()
  const expiresAt = addOneMonth(paidAt).toISOString()

  const { error: updateError } = await adminClient
    .from('payment_orders')
    .update({
      status: 'paid',
      paid_at: paidAt.toISOString(),
      notify_payload: body,
      matched_text: payload.combinedText,
      updated_at: paidAt.toISOString(),
    })
    .eq('id', order.id)
    .eq('status', 'pending')

  if (updateError) {
    return NextResponse.json({ error: 'order update failed' }, { status: 500 })
  }

  const { error: membershipError } = await adminClient.from('memberships').upsert(
    {
      user_id: order.user_id,
      order_no: order.id,
      status: 'active',
      tier: order.tier,
      expires_at: expiresAt,
      updated_at: paidAt.toISOString(),
    },
    { onConflict: 'user_id' }
  )

  if (membershipError) {
    await adminClient
      .from('payment_orders')
      .update({
        status: 'activation_failed',
        updated_at: new Date().toISOString(),
      })
      .eq('id', order.id)

    return NextResponse.json({ error: 'membership activation failed' }, { status: 500 })
  }

  return NextResponse.json({
    ok: true,
    orderId: order.id,
    tier: order.tier,
    amount: formatAmount(order.amount_cents),
  })
}
