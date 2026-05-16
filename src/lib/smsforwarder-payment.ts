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

function normalizePaymentText(input: unknown) {
  return String(input ?? '')
    .replace(/[０-９]/g, (char) => String.fromCharCode(char.charCodeAt(0) - 0xfee0))
    .replace(/[．。]/g, '.')
    .replace(/\u00a0/g, ' ')
}

function amountMatchToCents(match: RegExpMatchArray) {
  const rawAmount = match[1]?.replace(/[，,]/g, '')
  const amount = Number(rawAmount)
  if (Number.isFinite(amount) && amount > 0) {
    return Math.round(amount * 100)
  }
  return null
}

export function parsePaidAmountCents(input: unknown) {
  const text = normalizePaymentText(input)
  const amount = '([0-9]+(?:[，,][0-9]{3})*(?:\\.[0-9]{1,2})?|[0-9]+)'
  const patterns = [
    new RegExp(`(?:收款到账|微信支付收款|成功收款|经营收款|收款|到账|收入|入账)[\\s\\S]{0,120}?(?:￥|¥|RMB|CNY)\\s*${amount}`, 'i'),
    new RegExp(`(?:收款到账|微信支付收款|成功收款|经营收款|收款|到账|收入|入账)[\\s\\S]{0,120}?(?:收款金额|到账金额|实收金额|金额|实收|人民币)[:：\\s]*(?:￥|¥|RMB|CNY)?\\s*${amount}\\s*元?`, 'i'),
    new RegExp(`(?:收款到账|微信支付收款|成功收款|经营收款|收款|到账|收入|入账)[\\s\\S]{0,120}?${amount}\\s*元`, 'i'),
    new RegExp(`(?:￥|¥|RMB|CNY)\\s*${amount}`, 'i'),
    new RegExp(`${amount}\\s*元`, 'i'),
  ]

  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (!match) continue
    const cents = amountMatchToCents(match)
    if (cents) return cents
  }

  return null
}

export function isOutgoingPaymentNotification(input: unknown) {
  const text = String(input ?? '')
  const incomingPatterns = [
    /收款/,
    /收付款助手/,
    /经营收款/,
    /商家助手/,
    /到账/,
    /收入/,
    /入账/,
    /成功收款/,
    /微信支付收款/,
    /(顾客|买家|客户|用户|对方).{0,12}(付款|支付)/,
    /(向你|给你).{0,12}(付款|转账|支付)/,
    /(已收到|你已收到).{0,12}(付款|转账|支付)/,
  ]

  if (incomingPatterns.some((pattern) => pattern.test(text))) {
    return false
  }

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

function collectPrimitiveText(value: unknown, result: string[] = []) {
  if (value == null) return result

  if (typeof value === 'string' || typeof value === 'number') {
    result.push(String(value))
    return result
  }

  if (Array.isArray(value)) {
    value.forEach((item) => collectPrimitiveText(item, result))
    return result
  }

  if (typeof value === 'object') {
    Object.values(value as Record<string, unknown>).forEach((item) => collectPrimitiveText(item, result))
  }

  return result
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

  const fallbackText = collectPrimitiveText(body).join('\n')

  return {
    token: token ? String(token) : '',
    appName: appName ? String(appName) : '',
    packageName: packageName ? String(packageName) : '',
    title: title ? String(title) : '',
    content: content ? String(content) : '',
    combinedText: [combinedText, fallbackText].filter(Boolean).join('\n'),
  }
}
