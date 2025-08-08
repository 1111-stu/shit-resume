"use client"

export async function extractTextFromPdf(file: File): Promise<string> {
  // 无 worker 的纯客户端回退：避免跨域 Worker 错误
  const { getDocument } = await import("pdfjs-dist")
  const arrayBuffer = await file.arrayBuffer()
  const pdf = await getDocument({ data: arrayBuffer, disableWorker: true }).promise

  const max = pdf.numPages
  const pages: string[] = []
  for (let i = 1; i <= max; i++) {
    const page = await pdf.getPage(i)
    const content = await page.getTextContent()
    const strings = (content.items as any[]).map((it) => (it?.str ? String(it.str) : ""))
    pages.push(strings.join(" "))
  }
  return pages
    .join("\n\n--- Page Break ---\n\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}
