import { NextResponse } from 'next/server'
import { verifyHeart } from '@/lib/vmq'

export const dynamic = 'force-dynamic'

function handle(t: string | null, sign: string | null) {
  if (!t || !sign) return NextResponse.json({ code: -1, msg: '参数缺失' })
  if (!verifyHeart(t, sign)) return NextResponse.json({ code: -1, msg: '签名错误' })
  return NextResponse.json({ code: 1, msg: '心跳成功' })
}

export async function GET(request: Request) {
  const url = new URL(request.url)
  return handle(url.searchParams.get('t'), url.searchParams.get('sign'))
}

export async function POST(request: Request) {
  const ct = request.headers.get('content-type') ?? ''
  let t: string | null = null
  let sign: string | null = null
  if (ct.includes('application/json')) {
    const body = await request.json().catch(() => ({})) as { t?: string; sign?: string }
    t = body.t ?? null
    sign = body.sign ?? null
  } else {
    const form = await request.formData()
    t = form.get('t')?.toString() ?? null
    sign = form.get('sign')?.toString() ?? null
  }
  return handle(t, sign)
}
