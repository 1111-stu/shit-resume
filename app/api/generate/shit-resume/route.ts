import { generateText } from "ai"
import { ollama } from "@ai-sdk/ollama"
import { fallbackShitResume } from "@/lib/fallback-ai"

async function tryOllama(prompt: string, model: string, baseURL: string) {
  const { text } = await generateText({
    model: ollama(model, { baseURL }),
    prompt,
  })
  return text
}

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

    try {
      const out = await tryOllama(prompt, m, base)
      return new Response(JSON.stringify({ output: out }), {
        headers: { "Content-Type": "application/json" },
      })
    } catch (e) {
      const out = fallbackShitResume(text)
      return new Response(JSON.stringify({ output: out }), {
        headers: { "Content-Type": "application/json", "x-fallback": "1" },
      })
    }
  } catch (err: unknown) {
    console.error(err)
    return new Response(JSON.stringify({ error: "服务端错误" }), { status: 500 })
  }
}
