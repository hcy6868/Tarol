const fs = require('fs')
const path = require('path')
const crypto = require('crypto')
const { createClient } = require('@supabase/supabase-js')

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), '.env.local')
  if (!fs.existsSync(envPath)) return

  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/)
  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const index = trimmed.indexOf('=')
    if (index === -1) continue
    const key = trimmed.slice(0, index).trim()
    const value = trimmed.slice(index + 1).trim()
    if (!process.env[key]) process.env[key] = value
  }
}

function arg(name, fallback) {
  const prefix = `--${name}=`
  const found = process.argv.find((item) => item.startsWith(prefix))
  return found ? found.slice(prefix.length) : fallback
}

function makeCode(prefix) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const bytes = crypto.randomBytes(12)
  let body = ''

  for (const byte of bytes) {
    body += alphabet[byte % alphabet.length]
  }

  const grouped = body.match(/.{1,4}/g).join('-')
  return {
    display: `${prefix}-${grouped}`,
    stored: `${prefix}${body}`,
  }
}

async function main() {
  loadEnvLocal()

  const tier = arg('tier', 'pro')
  const count = Number(arg('count', '1'))
  const durationDays = Number(arg('days', '30'))
  const maxRedemptions = Number(arg('uses', '1'))
  const note = arg('note', '')
  const prefix = arg('prefix', tier.toUpperCase())

  if (!['pro', 'max'].includes(tier)) {
    throw new Error('--tier must be pro or max')
  }

  if (!Number.isInteger(count) || count < 1 || count > 200) {
    throw new Error('--count must be an integer between 1 and 200')
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY')
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  })

  const rows = Array.from({ length: count }, () => {
    const code = makeCode(prefix)
    return {
      code: code.stored,
      tier,
      duration_days: durationDays,
      max_redemptions: maxRedemptions,
      note: note || null,
    }
  })

  const { data, error } = await supabase
    .from('activation_codes')
    .insert(rows)
    .select('code, tier, duration_days, max_redemptions')

  if (error) throw error

  for (const item of data) {
    const codePrefix = item.tier.toUpperCase()
    const body = item.code.startsWith(codePrefix) ? item.code.slice(codePrefix.length) : item.code
    const code = `${codePrefix}-${body.match(/.{1,4}/g).join('-')}`
    console.log(`${code}  ${item.tier.toUpperCase()}  ${item.duration_days} days  ${item.max_redemptions} use(s)`)
  }
}

main().catch((error) => {
  console.error(error.message || error)
  process.exit(1)
})
