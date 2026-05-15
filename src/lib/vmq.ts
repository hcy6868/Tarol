import crypto from 'crypto'
import { createClient } from '@supabase/supabase-js'

const KEY = process.env.VMQ_KEY ?? ''

export type PayType = 1 | 2

export function md5(str: string) {
  return crypto.createHash('md5').update(str).digest('hex')
}

export function signHeart(t: string | number) {
  return md5(`${t}${KEY}`)
}

export function signPush(t: string | number, type: PayType, price: string) {
  return md5(`${t}${type}${price}${KEY}`)
}

export function verifyHeart(t: string | number, sign: string) {
  return signHeart(t) === sign
}

export function verifyPush(t: string | number, type: PayType, price: string, sign: string) {
  return signPush(t, type, price) === sign
}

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
