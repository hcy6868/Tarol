const DASHSCOPE_URL = 'https://dashscope.aliyuncs.com/api/v1/services/aigc/text2image/image-synthesis'

export async function POST(req: Request) {
  const apiKey = process.env.WANXIANG_API_KEY
  if (!apiKey) {
    console.error('[image/generate] WANXIANG_API_KEY not set')
    return Response.json({ error: '未配置 Wanxiang API Key' }, { status: 500 })
  }

  let prompt: string
  try {
    ;({ prompt } = (await req.json()) as { prompt: string })
  } catch {
    return Response.json({ error: '请求体格式错误' }, { status: 400 })
  }

  if (!prompt) {
    return Response.json({ error: 'prompt 不能为空' }, { status: 400 })
  }

  console.log('[image/generate] requesting with prompt:', prompt.slice(0, 80))

  const body = {
    model: 'wan2.2-t2i-flash',
    input: { prompt },
    parameters: {
      size: '768*1024',
      n: 1,
      watermark: false,
    },
  }

  try {
    const res = await fetch(DASHSCOPE_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    })

    if (!res.ok) {
      const err = await res.text()
      console.error('[image/generate] Wanxiang error:', res.status, err)
      return Response.json({ error: `Wanxiang API ${res.status}` }, { status: 502 })
    }

    const data = (await res.json()) as {
      output?: { task_status?: string; results?: { url: string }[]; task_id?: string }
    }

    const imageUrl = data.output?.results?.[0]?.url
    if (imageUrl) {
      console.log('[image/generate] success:', imageUrl.slice(0, 80))
      return Response.json({ imageUrl })
    }

    console.error('[image/generate] no results:', JSON.stringify(data).slice(0, 200))
    return Response.json({ error: '未返回图片' }, { status: 502 })
  } catch (err) {
    console.error('[image/generate] fetch error:', err)
    return Response.json({ error: '请求万相失败' }, { status: 502 })
  }
}
