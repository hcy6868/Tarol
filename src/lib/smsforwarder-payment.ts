import { createClient as createSupabaseClient } from '@supabase/supabase-js'

export type PaymentTier = 'pro' | 'max'

export const PAYMENT_TIERS: Record<PaymentTier, { name: string; baseAmountCents: number }> = {
  pro: { name: 'PRO', baseAmountCents: 600 },
  max: { name: 'MAX', baseAmountCents: 2000 },
}

export const PAYMENT_ORDER_TTL_MINUTES = 15

export function getAdminClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    }
  )
}

export function formatAmount(cents: number) {
  return (cents / 100).toFixed(2)
}

export function getPaymentTier(value: unknown): PaymentTier | null {
  return value === 'pro' || value === 'max' ? value : null
}

export function addOneMonth(date = new Date()) {
  const expiresAt = new Date(date)
  expiresAt.setMonth(expiresAt.getMonth() + 1)
  return expiresAt
}

export function parsePaidAmountCents(input: unknown) {
  const text = String(input ?? '')
  const patterns = [
    /(?:收款|到账|收入|入账|成功收款|微信支付收款)[^\d]{0,12}([0-9]+(?:\.[0-9]{1,2})?)\s*元?/,
    /(?:￥|¥)\s*([0-9]+(?:\.[0-9]{1,2})?)/,
    /([0-9]+(?:\.[0-9]{1,2})?)\s*元/,
  ]

  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (!match) continue
    const amount = Number(match[1])
    if (Number.isFinite(amount) && amount > 0) {
      return Math.round(amount * 100)
    }
  }

  return null
}

export function isOutgoingPaymentNotification(input: unknown) {
  const text = String(input ?? '')
  const outgoingPatterns = [
    /付款/,
    /支付成功/,
    /扣款/,
    /消费/,
    /支出/,
    /已支付/,
    /已付款/,
    /转账给/,
    /退款/,
    /退款成功/,
  ]

  return outgoingPatterns.some((pattern) => pattern.test(text))
}

export function normalizeSmsForwarderPayload(body: Record<string, unknown>) {
  const token =
    body.token ??
    body.Token ??
    body.key ??
    body.secret ??
    body.sign

  const appName =
    body.app_name ??
    body.appName ??
    body.app ??
    body.from ??
    body.FROM ??
    body.APP_NAME

  const packageName =
    body.package_name ??
    body.packageName ??
    body.PACKAGE_NAME

  const title =
    body.title ??
    body.TITLE ??
    body.notification_title ??
    body.name

  const content =
    body.msg ??
    body.MSG ??
    body.content ??
    body.text ??
    body.message ??
    body.notification_content ??
    body.body

  const combinedText = [appName, packageName, title, content]
    .filter(Boolean)
    .map(String)
    .join('\n')

  return {
    token: token ? String(token) : '',
    appName: appName ? String(appName) : '',
    packageName: packageName ? String(packageName) : '',
    title: title ? String(title) : '',
    content: content ? String(content) : '',
    combinedText,
  }
}
