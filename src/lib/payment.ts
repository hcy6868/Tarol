import crypto from 'crypto'

const AFDIAN_API = 'https://afdian.com/api/open'
const AFDIAN_USER_ID = process.env.AFDIAN_USER_ID!
const AFDIAN_TOKEN = process.env.AFDIAN_TOKEN!

function afdianSign(params: Record<string, string>): string {
  const sorted = Object.keys(params).sort()
  const raw = sorted.map((k) => k + params[k]).join('')
  return crypto.createHash('md5').update(AFDIAN_TOKEN + raw).digest('hex')
}

export async function queryOrdersByTradeNo(out_trade_no: string) {
  const ts = String(Math.floor(Date.now() / 1000))
  const paramsObj = { page: '1', out_trade_no }

  const body: Record<string, string> = {
    user_id: AFDIAN_USER_ID,
    params: JSON.stringify(paramsObj),
    ts,
  }

  body.sign = afdianSign({ user_id: body.user_id, params: body.params, ts: body.ts })

  const res = await fetch(`${AFDIAN_API}/query-order`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

  const json = await res.json() as {
    ec: number
    em?: string
    data?: { list: Array<{ out_trade_no: string; total_amount: string; plan_title: string; remark: string }> }
  }

  return json
}

function toSignValue(v: unknown): string {
  if (typeof v === 'string') return v
  return JSON.stringify(v)
}

export function verifyWebhook(body: Record<string, unknown>): boolean {
  const incomingSign = body.sign as string | undefined
  if (!incomingSign) return false

  const { sign: _, ...rest } = body
  const flat: Record<string, string> = {}
  for (const [k, v] of Object.entries(rest)) {
    flat[k] = toSignValue(v)
  }
  const expected = afdianSign(flat)
  return incomingSign === expected
}
