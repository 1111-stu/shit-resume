### shit-resume

一个基于 Next.js 15 的小工具：
- 将 PDF 简历解析为 Markdown 或纯文本
- 生成“阴阳怪气”的专业点评（Markdown）
- 一键把简历改写为“口水话”风格的 Shit-Resume

支持直连本地/远程 Ollama 模型服务；在无法连接模型时自动降级为本地兜底文案，保证 Demo 可用。

---

### 功能特性
- PDF → Markdown：优先服务端 `pdf2md-js` 转换，失败时回退到客户端 `pdfjs-dist` 纯文本提取
- 两类生成：
  - /api/generate/evaluate：阴阳怪气但专业的简历点评（Markdown 流式）
  - /api/generate/shit-resume：口水话/套话版 Shit-Resume（纯文本流式）
- 流式输出 + 前端“打字机”展示
- 离线兜底：无法连通模型服务时仍可展示示例效果

---

### 技术栈
- 应用框架：Next.js 15（App Router）
- 前端：React 19、Shadcn UI（Radix UI 组件）、Tailwind（通过 `@tailwindcss/postcss`）
- 服务端：Next Route Handlers（Node.js 运行时）
- AI 客户端：`ollama` NPM 包（直连 Ollama 服务）
- PDF 处理：`pdf2md-js`（服务端）、`pdfjs-dist`（浏览器回退）

---

### 环境要求
- Node.js 18.18+（推荐 Node.js 20 LTS）
- 包管理器：pnpm（推荐）或 npm / yarn
- 可选：已安装并运行的 Ollama（本机或远程）
  - 默认地址：`http://localhost:11434`
  - 默认模型：`llama3`（可在界面中修改）

安装 Ollama（MacOS 示例）：

```bash
brew install ollama
ollama serve  # 启动服务，默认 http://localhost:11434
ollama pull llama3.2:1b  # 拉取默认使用的模型
```

---

### 快速开始
1) 安装依赖

```bash
pnpm i
# 或 npm i / yarn
```

2) 本地启动

```bash
pnpm dev
# 打开 http://localhost:3000
```

3) 生产构建与启动

```bash
pnpm build
pnpm start
```

提示：如果没有可用的 Ollama 服务，应用仍可运行，但生成内容会使用“本地兜底文案”。

---

### 界面使用说明
- Step 1：上传 PDF（推荐）或直接粘贴简历文本到输入框
- Step 2：右侧设置 Ollama 服务地址与模型名（可保留默认）
- Step 3：点击“生成阴阳怪气点评（MD）”或“一键生成 Shit-Resume（口水话）”
- 结果展示：
  - 点评为 Markdown 渲染
  - Shit-Resume 为纯文本块
  - 顶部提示会在使用离线兜底时显示说明

---

### API 文档

- 公共约定
  - 错误统一返回 JSON：`{ error: string }`
  - 流式接口使用 chunked 传输；降级/失败时依旧返回完整文本

- POST `/api/generate/evaluate`
  - 功能：根据简历内容生成“阴阳怪气”风格点评（Markdown）
  - 请求体（JSON）：
    - `text`: string，必填，简历原文（可为 Markdown）
    - `model`: string，选填，默认 `llama3`
    - `baseUrl`: string，选填，默认 `http://localhost:11434`
  - 响应：`text/markdown; charset=utf-8`，流式
  - 响应头：`x-fallback: 1` 表示使用了本地兜底

- POST `/api/generate/shit-resume`
  - 功能：将简历改写为口水话风格 Shit-Resume（纯文本）
  - 请求体（JSON）：同上
  - 响应：`text/plain; charset=utf-8`，流式
  - 响应头：`x-fallback: 1` 表示使用了本地兜底

- POST `/api/pdf2md`
  - 功能：将上传的 PDF 转为 Markdown
  - 请求：`multipart/form-data`，字段 `file` 为 PDF 文件
  - 响应：`application/json`，形如：`{ "markdown": string }`

示例请求：

```bash
# 口水话 Shit-Resume（流式）
curl -N -X POST http://localhost:3000/api/generate/shit-resume \
  -H 'Content-Type: application/json' \
  -d '{"text":"Hello Resume","model":"llama3","baseUrl":"http://localhost:11434"}'

# 阴阳怪气点评（流式 Markdown）
curl -N -X POST http://localhost:3000/api/generate/evaluate \
  -H 'Content-Type: application/json' \
  -d '{"text":"Hello Resume","model":"llama3","baseUrl":"http://localhost:11434"}'

# PDF → Markdown
curl -X POST http://localhost:3000/api/pdf2md \
  -F file=@/absolute/path/to/resume.pdf
```

---

### 目录结构

```text
app/
  api/
    generate/
      evaluate/route.ts        # 点评生成（Markdown 流式）
      shit-resume/route.ts     # 口水话生成（纯文流式）
    pdf2md/route.ts            # PDF → Markdown（服务端转换）
  globals.css
  layout.tsx
  page.tsx                     # 首页，挂载组件

components/
  shit-resume-app.tsx          # 主页面与交互逻辑（上传/粘贴/调用/展示）
  ui/*                         # Shadcn/Radix UI 封装组件

hooks/
  use-toast.ts                 # 轻提示封装

lib/
  pdf.ts                       # 客户端回退：pdfjs-dist 纯文本提取
  pdf2md-client.ts             # 调用 /api/pdf2md 的前端客户端
  fallback-ai.ts               # 生成的离线兜底文案
  utils.ts                     # Tailwind 类合并工具

public/                        # 静态资源
```

---

### 部署与注意事项
- 服务端运行时：本项目的 Route Handlers 使用 Node.js 运行时，并依赖 `ollama` NPM 包；部署目标需支持 Node.js 运行时
- 生产部署：
  - 传统服务器/容器：可直接 `pnpm build && pnpm start`
  - 托管平台（如 Vercel）：若平台无法直连你的 Ollama 服务，页面将自动降级为本地兜底（功能可用但非真实模型输出）
- 模型联通：建议将应用与 Ollama 部署在同一内网，或为 Ollama 配置安全可达的公网访问；前端可在 UI 中修改 `baseUrl` 与 `model`
- 资源优化：当前 `next.config.mjs` 关闭了构建期 ESLint/TS 严格校验并禁用了 Image 优化，若用于生产请按需开启

---

### 常见问题排查（FAQ）
- 生成失败/卡住：
  - 检查 Ollama 是否运行（`ollama serve`）、`baseUrl` 地址是否可达、模型是否存在（`ollama list`）
  - 预览/托管环境无法直连本机：请部署到你自己的服务器或修改为可达的远程地址
- `pdf2md-js` 转换失败：
  - 服务端日志会打印错误；前端会自动回退到 `pdfjs-dist` 纯文本提取
  - 扫描件/加密 PDF 的解析质量可能较差，建议直接粘贴文本
- 浏览器提示跨域：
  - 所有 PDF 解析与生成调用均走本域 `/api/*`，无需额外 CORS；若自行改为跨域调用，请正确配置 CORS

---

### 开发说明
- 脚本
  - `pnpm dev`：开发模式
  - `pnpm build`：生产构建
  - `pnpm start`：生产启动
  - `pnpm lint`：ESLint（构建不阻断）
- 代码风格
  - 采用函数式组件与 hooks
  - Tailwind 进行样式实现（`lib/utils.ts` 提供类名合并 `cn()`）
  - UI 组件位于 `components/ui/*`

---

### 许可
本项目用于学习与演示目的，未附带商业授权条款；如需用于商业环境，请自行补充许可证并进行合规评估。


