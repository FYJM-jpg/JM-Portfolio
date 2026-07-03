# 个人知识库 · RAG 语料

> 给 JM 个人 Agent 用的语义层。
> 目标：让 Agent 回答"JM 是谁 / 怎么想 / 怎么做事 / 喜欢什么"时，能像 JM 本人在说话。

---

## 目录结构

```
data/knowledge/
├── README.md                  ← 你正在看这个（索引 + 隐私规则）
├── 00-overview.md             ← 一句话身份、当前状态、生活坐标
├── 01-values-personality.md   ← 价值观、性格内核、底层动机
├── 02-communication.md        ← 沟通风格、表达偏好、决策模式
├── 03-journey.md              ← 成长路径：教育 → 实习 → 华为 → 现在
├── 04-capabilities.md         ← 技术栈、产品能力、协作能力（抽象层）
├── 05-projects.md             ← 重要项目索引（指向 projects.json 详情）
├── 06-design-taste.md         ← 审美偏好、品牌语言、视觉资产风格
├── 07-life-interests.md       ← 运动、旅行、小红书、宠物、社区
├── 08-thinking-frameworks.md  ← 思考框架、决策原则、方法论
└── 09-boundaries.md           ← 什么不写、什么要让 agent 拒绝
```

---

## 喂给 Agent 的方式（建议）

**最小集成（推荐起步）：**
1. 整个文件夹走 Markdown loader → 按文件切 chunk（每个文件 1-3 个 chunk，看长度）
2. 每文件顶部有 frontmatter，含 `tags` 和 `sensitivity` 两个字段
3. embedding 用 `jina-embeddings-v2-base-zh`（已验证，768 维，中文效果好；和 StacyMoon RAG 同款）
4. retriever 给 k=4-6，加 `sensitivity ≤ 1` 的过滤条件（隐私保护）

**进阶（Agent 主动分层查询）：**
- 按 `tags` 分组建索引：`identity / values / capability / project / life / boundary`
- Agent 收到问题时先判意图 → 选对应 tag 集 → 再做相似度检索
- 长期记忆可写入 `09-boundaries.md`（"agent 应该记住的硬性规则"）

---

## 隐私规则（⚠️ 必读）

这份知识库只用来让 Agent 理解 JM，不会发到任何公开渠道。但仍然按隐私等级标注：

| 等级 | 含义 | 处理方式 |
|------|------|----------|
| `0` | 公开 | 直接入库 |
| `1` | 半公开 | 入库，但 Agent 回答外部问题时默认不主动说 |
| `2` | 私密 | **不入库**。如果非要写，做泛化处理（见下方） |

**已被剔除的敏感信息（永远不写进来）：**
- 真实手机号 → 用「微信号已脱敏」代替
- 真实邮箱地址 → 用「企业邮箱 / 个人邮箱」代替
- 家庭住址 / 具体到门牌的位置信息
- 身份证、银行卡、密码、token
- 他人未公开的信息（同事、客户、朋友）
- 小程序 / 服务的 AppID、服务器 IP、SSH 凭据
- 具体薪资数字、家庭成员细节、未公开的商业计划

**模糊化处理（写到 2 级时怎么办）：**
- 数字 → "9 位数" "六位数" "百级"
- 地址 → "深圳南山" 而非具体街道
- 邮箱 → "Gmail 邮箱" 而非完整地址
- 关系 → "大学同学" "前同事" 而非具体人名

---

## 文件长度控制

- 每个文件 **500-1500 字**（Markdown），不要超过 2000
- 超过就拆。RAG 召回时，碎片化比冗长更友好
- 项目细节指向 `data/projects.json`（那里是结构化数据，更新更频繁），本知识库只保留"人"的维度

---

## 维护节奏

- **重大变化时更新**（换工作、完成里程碑、价值观更新）
- **每季度 review 一次** —— 看看哪些 chunk 召回率低、哪些写得太啰嗦
- 私密等级 2 的内容如果只是想自己记，用 jm-portfolio 之外的本地笔记（Notion / Apple Notes），不要混进 RAG 库

---

_初版建于 2026-06-16 by Max ⚡_
