"use client"

export async function pdfToMarkdown(file: File): Promise<string> {
  const fd = new FormData()
  fd.append("file", file)
  const res = await fetch("/api/pdf2md", {
    method: "POST",
    body: fd,
  })
  if (!res.ok) {
    const txt = await res.text()
    throw new Error(txt || "pdf2md 转换失败")
  }
  const data = (await res.json()) as { markdown: string }
  return data.markdown
}
