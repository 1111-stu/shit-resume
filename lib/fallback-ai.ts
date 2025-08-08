export function fallbackSarcasticReviewMd(raw: string): string {
  const text = (raw || "").trim()
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)

  const withNumbers = lines.filter((l) => /\b\d+(\.\d+)?%?|\b[0-9]{4}/.test(l))
  const techy = lines.filter((l) =>
    /\b(React|Next\.js|TypeScript|Node|PostgreSQL|Redis|Docker|K8s|Kubernetes|ECharts|WebGL|Vite|Playwright|Vitest|Zustand|RBAC|Feature Flag|可观测|优化|监控)\b/i.test(l),
  )
  const pick = (arr: string[], n: number) =>
    Array.from({ length: n }, (_, i) => arr[i % Math.max(1, arr.length)]).map((s) => s || "")

  const good = Array.from(new Set(pick(withNumbers.length ? withNumbers : techy, 4))).map(
    (s) => `- 看得出来你${s ? `确实做过「${s.replace(/^-+/, "")}」这类事` : "有过实操"}, 勉强算是有“证据”的亮点。`,
  )

  const todo = [
    "- 每一条经历补齐「场景-动作-结果」三件套（结果要量化，别用“显著”“极大”这类万能口号）。",
    "- 技能表别堆清单，挑 6-8 个你真能写 Demo/答追问的；其余移到项目细节里自然体现。",
    "- 业绩数字写成「前/后 对比 + 口径 + 样本规模」，比如「LCP 由 3.8s 降至 2.6s（P75，n=120w UV/月）」。",
    "- 调整顺序：把“可验证成果”的项目放在最靠前的位置，流水账经历请靠后或折叠为 1 行。",
    "- 删除“负责…参与…”口头禅，改成动词 + 对象 + 指标（如：重构结算流程，Crash 率从 2.3% 降至 0.4%）。",
    "- 每段经历给 1 个「复盘反思」点，体现你能把经验迁移到下一份工作。",
  ]

  const layout = [
    "- 标题区只留姓名 + 1 个主联系方式；城市在标题末尾小字即可。",
    "- 一级标题控制在 3-4 个：教育/工作/项目/技能；把证书/奖项合并到对应条目最后一行。",
    "- 列表采用动词开头的要点句，避免整段话；同一模块内条目数量尽量均衡。",
    "- 数字统一使用同一单位与口径，注意中英文标点一致性与等宽数字。",
  ]

  const templates = [
    "- 通过【动作/方法】将【对象/流程】从【基线值】优化到【结果值】（口径：P75/近30天，样本：XX万UV）。",
    "- 设计并落地【机制/平台】，覆盖【范围/角色】，将【关键指标】变化【具体百分比】。",
    "- 在【复杂场景】下，采用【技术/策略】解决【核心瓶颈】，将【耗时/Crash/错误率】降至【结果值】。",
    "- 将【需求/模块】拆解为【N】个里程碑，以【节奏/灰度策略】推进，上线后【业务指标】提升【百分比】。",
    "- 构建【监控/告警/可观测】链路，定位【问题类型】，平均修复时长从【值A】到【值B】。",
    "- 与【角色】协同，建立【规范/协议】，将【返工/Bug 率】降低【百分比】。",
    "- 主导【重构/迁移】（技术栈：XXX），兼容【端/地区】，TTFB/LCP 分别改善【数值】。",
  ]

  return [
    "## 总体印象",
    "乍一看内容不少，但像把生活流水账按 Ctrl+C/Ctrl+V 贴上来；细看又发现有点“像样的证据”，只是躲在一堆形容词后面，挺会捉迷藏。",
    "",
    "## 写得还算像样的点",
    ...good,
    "",
    "## 还能勉强改一改的地方",
    ...todo,
    "",
    "## 结构与版式建议",
    ...layout,
    "",
    "## 可直接替换的句子模板",
    ...templates,
  ].join("\n")
}

export function fallbackShitResume(raw: string): string {
  const text = (raw || "").trim()
  const base = text.replace(/[#*_`>]/g, "")
  const chunks = base.split(/\n{2,}/).map((c) => c.replace(/\s+/g, " ").trim()).filter(Boolean)
  const filler = [
    "在多维度协同赋能的大背景下，本人以前瞻视角洞察行业脉搏，持续牵引关键抓手落地闭环成效，务实推动质效齐升。",
    "围绕价值创造这一终极命题，我坚持以结果为导向，以数据为依据，形成了可复制、可迁移的系统方法论与最佳实践。",
    "通过体系化沉淀经验，我不仅做到高效响应复杂挑战，更能以点带面，促进组织层面的认知升级与机制优化。",
  ]
  const puff = (s: string) =>
    `在该模块中，我以极强的主人翁意识对${s}进行纵深推进，既关注端到端全链路细节，又站在宏观层面把握节奏，最终实现了阶段性的里程碑式突破。`

  const body = [
    "【基本情况】",
    "本人综合素质全面，沟通顺畅，学习力与自驱力并重，能在高压与不确定环境中自我稳定运行并保持输出质量。",
    "",
    filler[0],
    "",
    "【教育与背景】",
    "在知识结构方面，我注重通识与技术并行，不拘泥于某一单点，而是重视底层原理的融会贯通与跨域迁移能力。",
    "",
    "【经历与实践】",
    ...chunks.slice(0, 6).map(puff),
    "",
    filler[1],
    "",
    "【方法与成效】",
    "我始终坚持用数据说话，但不被数字绑架；强调问题的结构化拆解，同时保证落地节奏与风险对齐；",
    "在推进过程中注重复盘回收，形成知识资产，促使团队整体作业方式的规模化升级。",
    "",
    filler[2],
    "",
    "【结语】",
    "未来我将继续在更大范围内释放综合影响力，围绕价值、效率与体验三位一体持续发力，助力组织在复杂多变的环境下实现可持续稳健增长。",
  ].join("\n\n")

  // 控制长度适中
  const final = body.length < 800 ? body + "\n\n（注：以上为极其正式且富含正能量的口水版自述，敬请斟酌。）" : body
  return final
}
