import { Ollama } from "ollama"
import { fallbackShitResume } from "@/lib/fallback-ai"

export async function POST(req: Request) {
  try {
    const { text, model, baseUrl } = (await req.json()) as {
      text?: string
      model?: string
      baseUrl?: string
    }
    if (!text || !text.trim()) {
      return new Response(JSON.stringify({ error: "缺少正文" }), { status: 400 })
    }
    const m = (model || "llama3").trim()
    const base = (baseUrl || "http://localhost:11434").trim()

    const prompt = [
      "把下面的简历改写成一份“Shit-Resume”。要求：",
      "- 中文输出，以“口水话/套话/空话/重复/自夸但没证据”的风格呈现；",
      "- 用大量模糊词（如：极大、非常、巨量、引领、颠覆、协同、赋能、闭环、牵引、抓手、抓总）；",
      "- 尽量拉长句子、堆叠形容词、加入无关而隆重的细节；",
      "- 不要编造敏感或违法信息，不包含人身攻击或歧视；",
      "- 保留基础信息（姓名/方式/教育/经历）但弱化专业度；",
      "- 字数 800-1200 字左右；",
      "- 不使用 Markdown 标题，直接纯文本分段即可。",
      "",
      "以下为原始简历：",
      "```resume",
      text,
      "```",
    ].join("\n")

    // 优先尝试走 Ollama 流式输出
    try {
      const client = new Ollama({ host: base })
      const iterator = await client.generate({ model: m, prompt, stream: true })
      const encoder = new TextEncoder()
      const stream = new ReadableStream<Uint8Array>({
        async start(controller) {
          try {
            for await (const part of iterator as any) {
              const chunk = (part?.response as string) ?? ""
              if (chunk) controller.enqueue(encoder.encode(chunk))
            }
            controller.close()
          } catch (e) {
            // 如果在流过程中失败，则直接切换为本地兜底一次性写完
            const out = fallbackShitResume(text)
            controller.enqueue(encoder.encode(out))
            controller.close()
          }
        },
      })

      return new Response(stream, {
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      })
    } catch (e) {
      // 无法连接模型时，改为本地兜底，但依然以流的形式返回
      const encoder = new TextEncoder()
      const out = fallbackShitResume(text)
      const stream = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(encoder.encode(out))
          controller.close()
        },
      })
      return new Response(stream, {
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "x-fallback": "1",
        },
      })
    }
  } catch (err: unknown) {
    console.error(err)
    return new Response(JSON.stringify({ error: "服务端错误" }), { status: 500 })
  }
}
