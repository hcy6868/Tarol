const fs = require('fs')
const path = require('path')

function loadDotEnv(filePath) {
  if (!fs.existsSync(filePath)) return

  for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([^#=\s]+)\s*=\s*(.*)\s*$/)
    if (!match || process.env[match[1]]) continue

    let value = match[2]
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    process.env[match[1]] = value
  }
}

function getProjectRef(projectUrl) {
  try {
    return new URL(projectUrl).hostname.split('.')[0]
  } catch {
    throw new Error('NEXT_PUBLIC_SUPABASE_URL is not a valid URL.')
  }
}

async function main() {
  const root = path.resolve(__dirname, '..')
  loadDotEnv(path.join(root, '.env.local'))

  const accessToken = process.env.SUPABASE_ACCESS_TOKEN
  const projectUrl = process.env.NEXT_PUBLIC_SUPABASE_URL

  if (!accessToken) {
    throw new Error(
      'Missing SUPABASE_ACCESS_TOKEN. Create one at https://supabase.com/dashboard/account/tokens and set it before running this script.'
    )
  }

  if (!projectUrl) {
    throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL.')
  }

  const templatesDir = path.join(root, 'supabase', 'email-templates')
  const confirmationContent = fs.readFileSync(path.join(templatesDir, 'confirm-signup.html'), 'utf8')
  const magicLinkContent = fs.readFileSync(path.join(templatesDir, 'magic-link.html'), 'utf8')
  const projectRef = getProjectRef(projectUrl)

  const res = await fetch(`https://api.supabase.com/v1/projects/${projectRef}/config/auth`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      mailer_otp_length: 6,
      mailer_subjects_confirmation: 'Mysterious 注册验证码',
      mailer_templates_confirmation_content: confirmationContent,
      mailer_subjects_magic_link: 'Mysterious 登录验证码',
      mailer_templates_magic_link_content: magicLinkContent,
    }),
  })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Supabase Management API failed (${res.status}): ${text}`)
  }

  console.log('Supabase Auth email templates updated.')
}

main().catch((error) => {
  console.error(error.message)
  process.exit(1)
})
