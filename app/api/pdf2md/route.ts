export async function POST(req: Request) {
  try {
    const form = await req.formData()
    const file = form.get("file")

    if (!(file instanceof File)) {
      return new Response(JSON.stringify({ error: "缺少文件" }), { status: 400 })
    }

    const arrayBuffer = await file.arrayBuffer()

    // 动态引入，避免在浏览器端打包
    let markdown = ""
    try {
      // pdf2md-js 可能导出 default 或具名方法，这里做兼容处理
      // 注意：该库为 Node.js 工具，必须运行在服务端（Route Handler）
      const mod: any = await import("pdf2md-js")
      const toMd =
        mod?.default ??
        mod?.pdf2md ??
        mod?.convert ??
        mod?.pdfToMd

      if (typeof toMd !== "function") {
        throw new Error("pdf2md-js 导出不包含可调用方法")
      }

      // 大多数 PDF 转换库接受 Buffer/Uint8Array；若需要可改为 Buffer.from()
      markdown = await toMd(new Uint8Array(arrayBuffer))
      if (!markdown || typeof markdown !== "string") {
        throw new Error("pdf2md-js 返回结果无效")
      }
    } catch (e) {
      // 统一抛出，交给前端 fallback
      console.error("pdf2md-js 转换失败：", e)
      return new Response(JSON.stringify({ error: "pdf2md-js 转换失败" }), { status: 500 })
    }

    return new Response(JSON.stringify({ markdown }), {
      headers: { "Content-Type": "application/json" },
    })
  } catch (err) {
    console.error(err)
    // 未捕获异常：按照 App Router 的错误处理约定返回 500，前端给予提示 [^2]
    return new Response(JSON.stringify({ error: "服务端错误" }), { status: 500 })
  }
}
