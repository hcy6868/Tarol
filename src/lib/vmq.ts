import crypto from 'crypto'
import { createClient } from '@supabase/supabase-js'

export type PayType = 1 | 2

export function genOrderId() {
  const ts = Date.now().toString(36)
  const rand = crypto.randomBytes(4).toString('hex')
  return `${ts}${rand}`
}

function getAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

const PRICE_OFFSETS = [0, -0.01, 0.01, -0.02, 0.02, -0.03, 0.03, -0.04, 0.04, -0.05, 0.05]

export async function pickRealPrice(base: number, type: PayType): Promise<number | null> {
  const admin = getAdmin()
  for (const offset of PRICE_OFFSETS) {
    const candidate = Math.round((base + offset) * 100) / 100
    if (candidate <= 0) continue
    const { data } = await admin
      .from('orders')
      .select('id')
      .eq('type', type)
      .eq('real_price', candidate)
      .eq('status', 'pending')
      .maybeSingle()
    if (!data) return candidate
  }
  return null
}

export function getAdminClient() {
  return getAdmin()
}
