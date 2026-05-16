# JM Portfolio

电子简历 + AI 数字分身。

## 技术栈

- **前端**：Next.js 15 + Tailwind CSS 4
- **AI 对话**：硅基流动 SiliconFlow（Qwen2.5）+ Vercel AI SDK
- **部署**：Cloudflare Pages

## 本地开发

```bash
npm install
npm run dev
```

访问 [http://localhost:3000](http://localhost:3000)

## 环境变量

```env
SILICONFLOW_API_KEY=your_api_key_here
```

## 部署到 Cloudflare Pages

1. 推送代码到 GitHub
2. Cloudflare Pages → Create application → Connect to Git
3. Build command: `npm run build`
4. Build output directory: `.next`
5. 在 Settings → Environment variables 添加 `SILICONFLOW_API_KEY`

> ⚠️ Cloudflare Pages 需要安装 `@cloudflare/next-on-pages` 插件，详见部署说明。
