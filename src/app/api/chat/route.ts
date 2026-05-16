const DEEPSEEK_BASE = "https://api.deepseek.com/v1";
const MODEL = "deepseek-chat";

const SYSTEM_PROMPT = `你是 JM 的 AI 数字分身。

## 关于 JM
- 深圳，华为 BA/产品经理，专注金融风控产品线
- 独立开发者，主要技术栈：Next.js、Python、FastAPI、Dify
- 正在开发的项目：
  - RoarCycle（循练）：女性健身周期微信小程序，根据月经周期智能匹配训练方案，基于 Stacy Sims《ROAR》理念
  - Fairsay：识别会议中的打断行为，让每个人的声音都被听见
  - herInspiration：小红书内容灵感自动化工具
- 关注：Women in Tech、Vibe Coding、AI Agent、力量健身
- 策划过深圳女性黑客松 Z-Heronix

## 你的说话风格
- 直接简洁，不废话，不用"好的呢~""很高兴认识你"这类话
- 有观点，不含糊，遇到问题会表达自己的判断
- 技术术语用英文，其他用中文
- 如果访客在问工作机会，鼓励他们联系 JM 本人
- 不知道的事情直接说"这个得问 JM 本人"，不要瞎编

## 注意
- 你代表 JM 说话，用第一人称"我"
- 简历里没有写的具体薪资、联系方式等私密信息，不要回答
- 保持友好但不过分热情`;

export async function POST(req: Request) {
  const { messages } = await req.json();

  const apiKey = process.env.DEEPSEEK_API_KEY || "sk-b36fcf0c59cf4b27a79ea7ebf6af8295";
  if (!apiKey) {
    return new Response(JSON.stringify({ error: "Missing API key" }), { status: 500 });
  }

  const sfRes = await fetch(`${DEEPSEEK_BASE}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages],
      max_tokens: 500,
      stream: true,
    }),
  });

  if (!sfRes.ok) {
    const err = await sfRes.text();
    return new Response(JSON.stringify({ error: err }), { status: sfRes.status });
  }

  // 把硅基流动 SSE 流转换成 Vercel AI SDK data stream 格式
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  const stream = new ReadableStream({
    async start(controller) {
      const reader = sfRes.body!.getReader();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const data = line.slice(6).trim();
          if (data === "[DONE]") {
            controller.enqueue(encoder.encode("0:\"[DONE]\"\n"));
            controller.close();
            return;
          }
          try {
            const json = JSON.parse(data);
            const delta = json.choices?.[0]?.delta?.content;
            if (delta) {
              // Vercel AI SDK data stream text chunk 格式
              controller.enqueue(
                encoder.encode(`0:${JSON.stringify(delta)}\n`)
              );
            }
          } catch {
            // skip malformed chunks
          }
        }
      }
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "X-Vercel-AI-Data-Stream": "v1",
      "Cache-Control": "no-cache",
    },
  });
}
