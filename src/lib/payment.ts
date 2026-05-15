export type Tier = 'free' | 'pro' | 'max'

export const TIER_PRICE: Record<Exclude<Tier, 'free'>, number> = {
  pro: 6,
  max: 20,
}

export function getTier(amount: string | number): Tier {
  const n = typeof amount === 'number' ? amount : parseFloat(amount)
  if (n >= TIER_PRICE.max) return 'max'
  if (n >= TIER_PRICE.pro) return 'pro'
  return 'free'
}
