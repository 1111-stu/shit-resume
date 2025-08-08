"use client"

import { useState, useMemo, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Separator } from "@/components/ui/separator"
import { useToast } from "@/hooks/use-toast"
import ReactMarkdown from "react-markdown"
import { cn } from "@/lib/utils"
import { Sparkles, Upload, Wand2 } from 'lucide-react'

import { type ChangeEvent } from "react"
import { extractTextFromPdf } from "@/lib/pdf"
import { pdfToMarkdown } from "@/lib/pdf2md-client"

export default function ShitResumeApp({
  defaultBaseUrl = "http://localhost:11434",
  defaultModel = "llama3",
}: {
  defaultBaseUrl?: string
  defaultModel?: string
}) {
  const { toast } = useToast()
  const [baseUrl, setBaseUrl] = useState<string>(defaultBaseUrl)
  const [model, setModel] = useState<string>(defaultModel)

  const [resumeText, setResumeText] = useState<string>("")
  const [mdReview, setMdReview] = useState<string>("")
  const [shitResume, setShitResume] = useState<string>("")

  const [parsing, setParsing] = useState<boolean>(false)
  const [genReviewPending, setGenReviewPending] = useState<boolean>(false)
  const [genShitPending, setGenShitPending] = useState<boolean>(false)

  const activeControllerRef = useRef<AbortController | null>(null)

  const canGenerate = useMemo(() => resumeText.trim().length > 0, [resumeText])

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.type !== "application/pdf") {
      toast({ title: "只能上传 PDF 文件", variant: "destructive" })
      return
    }
    setParsing(true)
    try {
      // 优先 PDF -> Markdown（服务端内部调用，无外部依赖）
      const md = await pdfToMarkdown(file)
      setResumeText(md || "")
      toast({ title: "已将 PDF 转为 Markdown" })
    } catch (err) {
      // 兜底：本地纯文本提取（禁用 worker，避免预览跨域）
      try {
        const text = await extractTextFromPdf(file)
        setResumeText(text || "")
        toast({ title: "已回退为纯文本解析", description: "pdf2md-js 不可用，已用本地解析提取文本。" })
      } catch (e2) {
        toast({
          title: "解析失败",
          description: "请尝试直接粘贴简历文本，或更换 PDF。",
          variant: "destructive",
        })
      }
    } finally {
      setParsing(false)
    }
  }

  async function generate(endpoint: "/api/generate/evaluate" | "/api/generate/shit-resume") {
    const body = { text: resumeText, model, baseUrl }
    const isReview = endpoint === "/api/generate/evaluate"

    // 取消上一次未完成的流
    if (activeControllerRef.current) activeControllerRef.current.abort()
    const controller = new AbortController()
    activeControllerRef.current = controller

    // 清空上次结果
    if (isReview) setMdReview("")
    else setShitResume("")

    const typeDelayMs = 8
    const append = async (chunk: string) => {
      // 打字机效果：逐字符追加
      for (let i = 0; i < chunk.length; i += 1) {
        if (controller.signal.aborted) return
        const ch = chunk[i]
        if (isReview) setMdReview((prev) => prev + ch)
        else setShitResume((prev) => prev + ch)
        // 微小延迟，营造打字感
        // eslint-disable-next-line no-await-in-loop
        await new Promise((r) => setTimeout(r, typeDelayMs))
      }
    }

    try {
      isReview ? setGenReviewPending(true) : setGenShitPending(true)
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: controller.signal,
      })
      if (!res.ok) {
        const txt = await res.text()
        throw new Error(txt || "请求失败")
      }

      const usedFallback = res.headers.get("x-fallback") === "1"
      if (usedFallback) {
        toast({
          title: "已使用本地离线生成",
          description: "预览环境可能无法直连 Ollama，已自动降级为离线生成效果。",
        })
      }

      const reader = res.body?.getReader()
      if (reader) {
        const decoder = new TextDecoder()
        while (true) {
          const { value, done } = await reader.read()
          if (done) break
          const text = decoder.decode(value, { stream: true })
          if (text) await append(text)
        }
      } else {
        // 非流式兜底
        const txt = await res.text()
        await append(txt)
      }
    } catch (err: unknown) {
      console.error(err)
      if (!controller.signal.aborted) {
        toast({
          title: "生成失败",
          description:
            "请检查 Ollama 是否在运行、baseURL 与 model 是否正确。如在预览环境，建议使用离线降级或部署后再试。",
          variant: "destructive",
        })
      }
    } finally {
      isReview ? setGenReviewPending(false) : setGenShitPending(false)
    }
  }

  function fillExample() {
    const example = `张三
电话：13800001234 | 邮箱：zhangsan@example.com | 上海
教育经历
- 复旦大学 计算机科学与技术 本科 2017.09 - 2021.06 GPA 3.6/4.0
- 主要课程：数据结构、操作系统、计算机网络、数据库系统、机器学习

工作经历
- 某互联网公司 前端工程师 2023.03 - 至今
  - 负责核心 C 端页面的性能优化，首页 FCP 降低 32%，LCP 降低 28%
  - 主导重构订单模块（React + TypeScript + Zustand），Bug 率环比降低 40%
  - 搭建可视化监控大屏（ECharts + WebGL），支持 20+ 业务指标

- SaaS 初创公司 全栈实习 2021.07 - 2023.02
  - 基于 Next.js + Node.js 实现多租户后台，支持 RBAC，服务 50+ 客户
  - 设计并落地灰度发布与 Feature Flag 流程，迭代效率提升 25%

项目经历
- 开源可视化组件库（维护者）
  - GitHub 2.1k⭐；覆盖折线/柱状/地图等 12 类图表，封装 35+ 组件
  - 编写 80% 单测，工具链 Vite + Vitest + Playwright

技能
- 前端：React/Next.js、TypeScript、Tailwind、Vite、Vitest、Playwright
- 后端：Node.js、PostgreSQL、Redis、Docker、K8s 基础
- 其他：性能优化、工程化、可观测性、灰度发布`
    setResumeText(example)
    toast({ title: "已填充示例简历" })
  }

  return (
    <div
      className={cn(
        "relative min-h-dvh",
        // 背景渐变 + 柔光
        "bg-[radial-gradient(1200px_600px_at_20%_-10%,#fff3ec,transparent_60%),radial-gradient(900px_500px_at_90%_-10%,#ffe9e2,transparent_60%)]"
      )}
    >
      {/* 背景彩色光斑 */}
      <div className="pointer-events-none absolute left-[-10%] top-[-10%] h-[420px] w-[420px] rounded-full bg-gradient-to-br from-orange-300/50 to-rose-300/40 blur-3xl" />
      <div className="pointer-events-none absolute right-[-8%] top-[5%] h-[380px] w-[380px] rounded-full bg-gradient-to-tr from-rose-300/40 to-orange-200/50 blur-3xl" />

      <div className="container mx-auto max-w-6xl px-4 py-10">
        <header className="mb-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-orange-200/60 bg-white/70 px-3 py-1 text-xs text-orange-700 shadow-sm backdrop-blur">
            <Sparkles className="h-3.5 w-3.5 text-orange-500" />
            {"AI 增强 · PDF → Markdown · 阴阳怪气点评 · 口水话生成"}
          </div>
          <h1
            className={cn(
              "mt-4 text-4xl font-extrabold tracking-tight md:text-5xl",
              "bg-gradient-to-r from-orange-600 via-rose-600 to-orange-500 bg-clip-text text-transparent"
            )}
          >
            shit-resume 工具
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground md:text-base">
            解析 PDF 简历、输出“阴阳怪气”风格的 Markdown
            点评；一键把简历改写成“口水话”的 Shit-Resume。
          </p>
        </header>

        <div className="grid gap-6 md:grid-cols-2">
          {/* 左卡：输入 */}
          <Card
            className={cn(
              "border-orange-200/60 bg-white/80 backdrop-blur",
              "shadow-[0_1px_0_rgba(255,85,54,.18),0_10px_30px_-10px_rgba(255,90,31,.25)]"
            )}
          >
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-orange-700">
                <Upload className="h-5 w-5 text-orange-500" />
                {"1) 提供简历内容"}
              </CardTitle>
              <CardDescription className="text-[13px]">
                {"上传 PDF（优先）或直接粘贴文本"}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-2">
                <Label htmlFor="pdf" className="text-[13px] text-foreground">
                  上传 PDF 文件
                </Label>
                <Input
                  id="pdf"
                  type="file"
                  accept="application/pdf"
                  onChange={handleFileChange}
                  disabled={parsing}
                  className={cn(
                    "cursor-pointer",
                    "file:mr-4 file:rounded-md file:border-0 file:bg-gradient-to-r file:from-orange-500 file:to-rose-500 file:px-4 file:py-2 file:text-sm file:font-medium file:text-white hover:file:from-orange-600 hover:file:to-rose-600",
                    "focus-visible:ring-orange-500/70"
                  )}
                />
                <p className="text-xs text-muted-foreground">
                  解析失败？可能是扫描件或加密文档，请直接将文本粘贴到下方。
                </p>
              </div>
              <Separator />
              <div className="grid gap-2">
                <Label
                  htmlFor="resumeText"
                  className="text-[13px] text-foreground"
                >
                  或粘贴简历文本
                </Label>
                <Textarea
                  id="resumeText"
                  placeholder="在此粘贴你的简历文本（或已转换的 Markdown）..."
                  className="min-h-[220px] rounded-xl border-orange-200/70 bg-orange-50/30 font-mono focus-visible:ring-orange-500/70"
                  value={resumeText}
                  onChange={(e) => setResumeText(e.target.value)}
                />
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="secondary"
                    onClick={fillExample}
                    className="rounded-full bg-white/80 text-orange-600 hover:bg-white shadow-sm"
                  >
                    填充示例
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setResumeText("");
                      setMdReview("");
                      setShitResume("");
                    }}
                    className="rounded-full text-rose-600 hover:bg-rose-50"
                  >
                    清空
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 右卡：模型设置 & 结果 */}
          <Card
            className={cn(
              "border-orange-200/60 bg-white/80 backdrop-blur",
              "shadow-[0_1px_0_rgba(255,85,54,.18),0_10px_30px_-10px_rgba(255,90,31,.25)]"
            )}
          >
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-orange-700">
                <Wand2 className="h-5 w-5 text-orange-500" />
                {"2) 模型设置 & 生成"}
              </CardTitle>
              <CardDescription className="text-[13px]">
                {"Ollama 本地或远程地址、模型名可自定义"}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label
                    htmlFor="baseUrl"
                    className="text-[13px] text-foreground"
                  >
                    Ollama Base URL
                  </Label>
                  <Input
                    id="baseUrl"
                    value={baseUrl}
                    onChange={(e) => setBaseUrl(e.target.value)}
                    placeholder="http://localhost:11434"
                    className="rounded-xl focus-visible:ring-orange-500/70"
                  />
                </div>
                <div className="grid gap-2">
                  <Label
                    htmlFor="model"
                    className="text-[13px] text-foreground"
                  >
                    模型名
                  </Label>
                  <Input
                    id="model"
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    placeholder="llama3.2:1b"
                    className="rounded-xl focus-visible:ring-orange-500/70"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <Button
                  disabled={!canGenerate || genReviewPending}
                  onClick={() => generate("/api/generate/evaluate")}
                  className={cn(
                    "rounded-full text-white shadow-lg transition-colors",
                    "bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600",
                    genReviewPending && "opacity-85"
                  )}
                >
                  {genReviewPending
                    ? "正在生成点评..."
                    : "生成阴阳怪气点评（MD）"}
                </Button>
                <Button
                  variant="outline"
                  disabled={!canGenerate || genShitPending}
                  onClick={() => generate("/api/generate/shit-resume")}
                  className={cn(
                    "rounded-full border-orange-300 text-orange-700 shadow-sm hover:bg-orange-50",
                    genShitPending && "opacity-85"
                  )}
                >
                  {genShitPending
                    ? "正在生成 Shit-Resume..."
                    : "一键生成 Shit-Resume（口水话）"}
                </Button>
              </div>

              <Separator className="my-2" />

              <Tabs defaultValue="review" className="w-full">
                <TabsList
                  className={cn(
                    "grid w-full grid-cols-2 rounded-full bg-orange-50 p-1",
                    "border border-orange-200/70"
                  )}
                >
                  <TabsTrigger
                    value="review"
                    className="rounded-full data-[state=active]:bg-white data-[state=active]:text-orange-700"
                  >
                    阴阳怪气点评（Markdown）
                  </TabsTrigger>
                  <TabsTrigger
                    value="shit"
                    className="rounded-full data-[state=active]:bg-white data-[state=active]:text-orange-700"
                  >
                    Shit-Resume
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="review" className="mt-4">
                  <div className="prose prose-sm max-w-none dark:prose-invert">
                    {mdReview ? (
                      <ReactMarkdown>{mdReview}</ReactMarkdown>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        点击上方按钮生成“阴阳怪气”点评（Markdown）。
                      </p>
                    )}
                  </div>
                </TabsContent>
                <TabsContent value="shit" className="mt-4">
                  {shitResume ? (
                    <pre className="whitespace-pre-wrap rounded-xl border border-orange-200/70 bg-orange-50/40 p-3 text-sm">
                      {shitResume}
                    </pre>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      点击上方按钮生成“口水话”版 Shit-Resume。
                    </p>
                  )}
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>

        <footer className="mt-10 text-xs text-muted-foreground">
          提示：预览环境可能无法直连本机
          Ollama；已内置离线降级生成，部署到你自己的环境后将自动使用真模型。
        </footer>
      </div>
    </div>
  );
}
