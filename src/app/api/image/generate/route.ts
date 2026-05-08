const DASHSCOPE_URL = 'https://dashscope.aliyuncs.com/api/v1/services/aigc/text2image/image-synthesis'

export async function POST(req: Request) {
  const apiKey = process.env.WANXIANG_API_KEY
  if (!apiKey) {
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

    const raw = await res.text()
    let data: Record<string, unknown>
    try {
      data = JSON.parse(raw)
    } catch {
      return Response.json({ error: `Wanxiang 返回异常: ${raw.slice(0, 120)}` }, { status: 502 })
    }

    // Check for API-level error (200 status but error code)
    if (data.code) {
      const msg = data.message || data.code
      return Response.json({ error: `Wanxiang: ${msg}` }, { status: 502 })
    }

    if (!res.ok) {
      return Response.json({ error: `Wanxiang API ${res.status}` }, { status: 502 })
    }

    const output = data.output as Record<string, unknown> | undefined
    const results = output?.results as Array<{ url?: string }> | undefined
    const imageUrl = results?.[0]?.url

    if (imageUrl) {
      return Response.json({ imageUrl })
    }

    // Check for async task
    const taskId = output?.task_id as string | undefined
    if (taskId) {
      const imageUrl = await pollTask(taskId, apiKey)
      if (imageUrl) return Response.json({ imageUrl })
      return Response.json({ error: '图片生成超时' }, { status: 502 })
    }

    return Response.json({ error: `未返回图片 — ${raw.slice(0, 100)}` }, { status: 502 })
  } catch (err) {
    return Response.json({ error: '请求万相失败' }, { status: 502 })
  }
}

async function pollTask(taskId: string, apiKey: string): Promise<string | null> {
  for (let i = 0; i < 30; i++) {
    await new Promise((r) => setTimeout(r, 2000))
    const res = await fetch(`https://dashscope.aliyuncs.com/api/v1/tasks/${taskId}`, {
      headers: { Authorization: `Bearer ${apiKey}` },
    })
    if (!res.ok) continue
    const data = (await res.json()) as { output?: { task_status?: string; results?: { url: string }[] } }
    if (data.output?.task_status === 'SUCCEEDED') return data.output.results?.[0]?.url ?? null
    if (data.output?.task_status === 'FAILED' || data.output?.task_status === 'CANCELED') return null
  }
  return null
}
