"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import JdMatchReport, { parseJdReport } from "@/components/JdMatchReport";

const SUGGESTIONS = [
  "JM 在华为做什么？",
  "她做过哪些 AI Agent 项目？",
  "粘贴 JD 看匹配度",
  "Vibe Coding 是怎么做的？",
];

const JD_PLACEHOLDER =
  "粘贴完整 JD（岗位职责 + 任职要求）查看匹配度…";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
}

function MessageBubble({ message }: { message: Message }) {
  const [expanded, setExpanded] = useState(false);
  const isUser = message.role === "user";
  const isLongUser = isUser && message.content.length > 280;
  const jdReport = !isUser ? parseJdReport(message.content) : null;
  const isJdStreaming =
    !isUser && message.content.includes("📋 JD 匹配报告") && !jdReport;

  const displayContent =
    isLongUser && !expanded
      ? `${message.content.slice(0, 280)}…`
      : message.content;

  return (
    <div className={`chat-msg-row ${isUser ? "chat-msg-row--user" : "chat-msg-row--ai"}`}>
      <div className={`chat-bubble ${isUser ? "chat-bubble--user" : "chat-bubble--ai"}`}>
        {!isUser && !jdReport && <span className="chat-bubble__prefix neon-green-text">{">"}</span>}

        {jdReport ? (
          <JdMatchReport data={jdReport} />
        ) : isJdStreaming ? (
          <div className="jd-report jd-report--loading">
            <div className="jd-report__header">
              <span className="jd-report__icon">📋</span>
              <div>
                <h3 className="jd-report__title">正在分析 JD…</h3>
                <p className="jd-report__subtitle">匹配分数计算中</p>
              </div>
            </div>
            <div className="jd-report__score-card jd-report__skeleton" />
          </div>
        ) : (
          <div className="chat-bubble__text whitespace-pre-wrap break-words">
            {displayContent}
            {isUser && <span className="chat-bubble__cursor">█</span>}
          </div>
        )}

        {isLongUser && (
          <button
            type="button"
            className="chat-bubble__expand"
            onClick={() => setExpanded((v) => !v)}
          >
            {expanded ? "收起" : "展开全文"}
          </button>
        )}
      </div>
    </div>
  );
}

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    if (open) scrollToBottom();
  }, [messages, open, isLoading, scrollToBottom]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      const t = setTimeout(() => inputRef.current?.focus(), 200);
      return () => clearTimeout(t);
    }
  }, [open]);

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [input, open]);

  const sendMessage = async (text: string) => {
    if (!text.trim()) return;
    const userMsg: Message = { id: Date.now().toString(), role: "user", content: text };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: newMessages.map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      if (!res.ok) throw new Error("API error");

      const aiMsg: Message = { id: (Date.now() + 1).toString(), role: "assistant", content: "" };
      setMessages([...newMessages, aiMsg]);

      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.startsWith("0:")) continue;
          try {
            const json = JSON.parse(line.slice(2)) as string;
            if (json === "[DONE]") continue;
            setMessages((prev) => {
              const next = [...prev];
              const last = next[next.length - 1];
              if (last?.role === "assistant") {
                last.content += json;
              }
              return next;
            });
          } catch {
            // ignore malformed chunks
          }
        }
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          role: "assistant",
          content: "连接丢失... 请确认 agent 服务已启动 ($ npm run dev:agent)",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!isLoading && input.trim()) sendMessage(input);
    }
  };

  return (
    <>
      {/* Mobile backdrop */}
      {open && (
        <button
          type="button"
          className="chat-backdrop"
          aria-label="关闭对话"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Float toggle */}
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="chat-fab"
        aria-label={open ? "关闭 AI 分身对话" : "和 JM 的 AI 分身聊聊"}
        aria-expanded={open}
      >
        {open ? (
          <svg width="18" height="18" fill="none" stroke="var(--neon-cyan)" strokeWidth="2" viewBox="0 0 24 24">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        ) : (
          <div className="relative">
            <svg width="20" height="20" fill="none" stroke="var(--neon-cyan)" strokeWidth="1.5" viewBox="0 0 24 24">
              <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
            </svg>
            <span className="chat-fab__dot" />
          </div>
        )}
      </button>

      {open && (
        <div className="chat-panel" role="dialog" aria-label="JM AI 分身对话">
          {/* Header */}
          <div className="chat-panel__header">
            <span className="chat-panel__dots" aria-hidden>
              <span className="bg-[#ff5f56]" />
              <span className="bg-[#ffbd2e]" />
              <span className="bg-[#27c93f]" />
            </span>
            <div className="chat-panel__identity">
              <div className="chat-panel__avatar">J</div>
              <div>
                <div className="chat-panel__title">jm@ai-twin ~ %</div>
                <div className="chat-panel__status">
                  <span className="chat-panel__status-dot" />
                  connected
                </div>
              </div>
            </div>
            <button
              type="button"
              className="chat-panel__close sm:hidden"
              onClick={() => setOpen(false)}
              aria-label="关闭"
            >
              ✕
            </button>
          </div>

          {/* Messages */}
          <div className="chat-panel__messages">
            {messages.length === 0 ? (
              <div className="chat-welcome">
                <p className="chat-welcome__cmd font-mono text-xs leading-relaxed">
                  <span className="neon-green-text">$</span>{" "}
                  <span style={{ color: "#00f0ff" }}>./greet.sh</span>
                  {"\n"}
                  <span style={{ color: "#71717a" }}>{">"} 👋 你好！我是 JM 的 AI 数字分身。</span>
                  {"\n"}
                  <span style={{ color: "#71717a" }}>
                    {">"} 招聘者可粘贴 JD 查看匹配度；也可问项目与经历。
                  </span>
                </p>
                <p className="chat-welcome__hint">// 快速提问</p>
                <div className="chat-suggestions">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => sendMessage(s)}
                      className="chat-suggestion"
                    >
                      <span className="chat-suggestion__prefix">{">"}</span>
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m) => <MessageBubble key={m.id} message={m} />)
            )}

            {isLoading && (
              <div className="chat-msg-row chat-msg-row--ai">
                <div className="chat-bubble chat-bubble--ai chat-bubble--typing">
                  <span className="neon-green-text">{">"}</span>
                  <span className="text-[#52525b]">processing</span>
                  <span className="inline-flex gap-1 items-center h-4 ml-1">
                    {[0, 1, 2].map((i) => (
                      <span key={i} className="typing-dot" style={{ animationDelay: `${i * 0.2}s` }} />
                    ))}
                  </span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input — textarea for multi-line JD paste */}
          <form onSubmit={handleSubmit} className="chat-panel__input-area">
            <span className="chat-panel__prompt" aria-hidden>
              {">"}
            </span>
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={JD_PLACEHOLDER}
              rows={1}
              className="chat-panel__textarea"
              disabled={isLoading}
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              className="chat-panel__send"
              aria-label="发送"
            >
              <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path d="M22 2L11 13M22 2L15 22l-4-9-9-4 20-7z" />
              </svg>
            </button>
          </form>

          <div className="chat-panel__accent" aria-hidden />
        </div>
      )}
    </>
  );
}
