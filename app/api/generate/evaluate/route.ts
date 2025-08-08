import { Ollama } from "ollama"
import { fallbackSarcasticReviewMd } from "@/lib/fallback-ai"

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
      "你是一名毒舌但专业的简历评审官，接下来请对这份简历进行“阴阳怪气”风格的点评，但需保持安全边界：",
      "- 不得包含人身攻击、歧视、色情、仇恨或低俗用语；",
      "- 语气可以挖苦、委婉讽刺，但需提供明确、可操作的建议；",
      "- 输出使用 Markdown，结构清晰，中文为主。",
      "",
      "请按以下结构输出：",
      "## 总体印象（1-2 句话，阴阳怪气但不失礼）",
      "## 写得还算像样的点",
      "- 至少 4 条要点，尽量引用简历中的事实作依据",
      "## 还能勉强改一改的地方",
      "- 至少 6 条可执行建议（量化、可验证、可落地）",
      "## 结构与版式建议",
      "- 从信息层级、可读性、量化数据、结果导向角度给出建议",
      "## 可直接替换的句子模板",
      "- 给 5-8 条可复制粘贴的优化句式（中英混排可）",
      "",
      "以下是候选人的简历原文：",
      "```resume",
      text,
      "```",
    ].join("\n")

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
            const out = fallbackSarcasticReviewMd(text)
            controller.enqueue(encoder.encode(out))
            controller.close()
          }
        },
      })

      return new Response(stream, {
        headers: { "Content-Type": "text/markdown; charset=utf-8" },
      })
    } catch (e) {
      const encoder = new TextEncoder()
      const out = fallbackSarcasticReviewMd(text)
      const stream = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(encoder.encode(out))
          controller.close()
        },
      })
      return new Response(stream, {
        headers: {
          "Content-Type": "text/markdown; charset=utf-8",
          "x-fallback": "1",
        },
      })
    }
  } catch (err: unknown) {
    console.error(err)
    return new Response(JSON.stringify({ error: "服务端错误" }), { status: 500 })
  }
}
