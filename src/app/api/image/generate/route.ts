const DASHSCOPE_URL = 'https://dashscope.aliyuncs.com/api/v1/services/aigc/text2image/image-synthesis'
const TASK_URL = 'https://dashscope.aliyuncs.com/api/v1/tasks'

export async function POST(req: Request) {
  const apiKey = process.env.WANXIANG_API_KEY
  if (!apiKey) {
    return Response.json({ error: '未配置 Wanxiang API Key' }, { status: 500 })
  }

  const { prompt } = (await req.json()) as { prompt: string }

  const body = {
    model: 'wan2.2-t2i-flash',
    input: { prompt },
    parameters: {
      size: '768*1024',
      n: 1,
      watermark: false,
      prompt_extend: true,
    },
  }

  const res = await fetch(DASHSCOPE_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'X-DashScope-Async': 'enable',
    },
    body: JSON.stringify(body),
  })

  if (!res.ok) {
    const err = await res.text()
    return Response.json({ error: `Wanxiang API 错误: ${err}` }, { status: res.status })
  }

  const data = (await res.json()) as {
    output?: { task_id?: string; task_status?: string; results?: { url: string }[] }
  }

  // Sync response — image ready immediately
  if (data.output?.results?.[0]?.url) {
    return Response.json({ imageUrl: data.output.results[0].url })
  }

  // Async — poll for result
  const taskId = data.output?.task_id
  if (!taskId) {
    return Response.json({ error: '未获取到任务 ID' }, { status: 500 })
  }

  const imageUrl = await pollTask(taskId, apiKey)
  if (!imageUrl) {
    return Response.json({ error: '图片生成超时' }, { status: 500 })
  }

  return Response.json({ imageUrl })
}

async function pollTask(taskId: string, apiKey: string): Promise<string | null> {
  for (let i = 0; i < 30; i++) {
    await sleep(2000)

    const res = await fetch(`${TASK_URL}/${taskId}`, {
      headers: { Authorization: `Bearer ${apiKey}` },
    })

    if (!res.ok) continue

    const data = (await res.json()) as {
      output?: { task_status?: string; results?: { url: string }[] }
    }

    const status = data.output?.task_status
    if (status === 'SUCCEEDED') {
      return data.output?.results?.[0]?.url ?? null
    }
    if (status === 'FAILED' || status === 'CANCELED') {
      return null
    }
  }
  return null
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms))
}
