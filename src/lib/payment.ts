import crypto from 'crypto'

const AFDIAN_API = 'https://afdian.com/api/open'
const AFDIAN_USER_ID = process.env.AFDIAN_USER_ID
const AFDIAN_TOKEN = process.env.AFDIAN_TOKEN

const PRO_PLAN_ID = '044664ee4a2a11f1b62452540025c377'
const MAX_PLAN_ID = '8b598e704b0111f1afa052540025c377'

export function getTier(planId?: string, totalAmount?: string | number) {
  if (planId === MAX_PLAN_ID) return 'max'
  if (planId === PRO_PLAN_ID) return 'pro'
  const amount = parseFloat(String(totalAmount ?? '0'))
  if (amount === 20) return 'max'
  if (amount === 6) return 'pro'
  return 'free'
}

function afdianSign(params: Record<string, string>): string {
  if (!AFDIAN_TOKEN) {
    throw new Error('AFDIAN_TOKEN is not configured')
  }

  const sorted = Object.keys(params).sort()
  const raw = sorted.map((k) => k + params[k]).join('')
  return crypto.createHash('md5').update(AFDIAN_TOKEN + raw).digest('hex')
}

export async function queryOrdersByTradeNo(out_trade_no: string) {
  if (!AFDIAN_USER_ID || !AFDIAN_TOKEN) {
    return { ec: 503, em: '爱发电通道未配置', data: { list: [] } }
  }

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
    data?: { list: Array<{ out_trade_no: string; total_amount: string; plan_id?: string; plan_title: string; remark: string }> }
  }

  return json
}
