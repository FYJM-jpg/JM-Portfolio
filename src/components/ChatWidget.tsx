"use client";

import { useChat } from "@ai-sdk/react";
import { useState, useRef, useEffect } from "react";

const SUGGESTIONS = [
  "JM 在做什么项目？",
  "她的技术栈是什么？",
  "在哪里工作？",
  "有合作机会吗？",
];

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { messages, input, handleInputChange, handleSubmit, isLoading, setInput } =
    useChat({ api: "/api/chat" });

  useEffect(() => {
    if (open) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, open]);

  return (
    <>
      {/* 悬浮按钮 */}
      <button
        onClick={() => setOpen(!open)}
        className="fixed bottom-6 right-6 z-50 w-12 h-12 rounded-full flex items-center justify-center shadow-md transition-transform hover:scale-110 active:scale-95"
        style={{
          background: "var(--accent)",
          boxShadow: "0 4px 16px rgba(37,99,235,0.3)",
        }}
        aria-label="和 JM 的 AI 分身聊聊"
      >
        {open ? (
          <svg width="18" height="18" fill="none" stroke="white" strokeWidth="2.5" viewBox="0 0 24 24">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        ) : (
          <svg width="20" height="20" fill="none" stroke="white" strokeWidth="2" viewBox="0 0 24 24">
            <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
          </svg>
        )}
      </button>

      {/* 对话面板 */}
      {open && (
        <div
          className="chat-panel fixed bottom-24 right-6 z-50 w-80 sm:w-96 flex flex-col"
          style={{
            background: "#ffffff",
            border: "1px solid var(--border)",
            borderRadius: "16px",
            boxShadow: "0 20px 60px rgba(0,0,0,0.12), 0 4px 16px rgba(0,0,0,0.06)",
            maxHeight: "520px",
          }}
        >
          {/* 头部 */}
          <div
            className="flex items-center gap-3 px-4 py-3"
            style={{ borderBottom: "1px solid var(--border)" }}
          >
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold text-white"
              style={{ background: "var(--accent)" }}
            >
              J
            </div>
            <div>
              <div className="text-sm font-semibold" style={{ color: "var(--text)" }}>
                JM 的 AI 分身
              </div>
              <div className="flex items-center gap-1.5">
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ background: "#22c55e" }}
                />
                <span className="text-xs" style={{ color: "var(--text-light)" }}>
                  在线
                </span>
              </div>
            </div>
          </div>

          {/* 消息区 */}
          <div
            className="flex-1 overflow-y-auto p-4 space-y-3"
            style={{ minHeight: 0, maxHeight: "320px" }}
          >
            {messages.length === 0 ? (
              <div className="space-y-3">
                <p className="text-sm" style={{ color: "var(--text-muted)" }}>
                  👋 你好！我是 JM 的 AI 分身，可以问关于她的工作、项目、技能等。
                </p>
                <div className="space-y-2">
                  <p className="text-xs" style={{ color: "var(--text-light)" }}>快速提问：</p>
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      onClick={() => setInput(s)}
                      className="block w-full text-left text-sm px-3 py-2 rounded-lg transition-colors"
                      style={{
                        background: "var(--bg-alt)",
                        color: "var(--accent)",
                        border: "1px solid var(--border)",
                      }}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`message-in flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className="max-w-[85%] px-3 py-2 rounded-2xl text-sm leading-relaxed"
                    style={
                      m.role === "user"
                        ? {
                            background: "var(--accent)",
                            color: "white",
                            borderBottomRightRadius: "4px",
                          }
                        : {
                            background: "var(--bg-alt)",
                            color: "var(--text-muted)",
                            border: "1px solid var(--border)",
                            borderBottomLeftRadius: "4px",
                          }
                    }
                  >
                    {m.content}
                  </div>
                </div>
              ))
            )}

            {isLoading && (
              <div className="flex justify-start">
                <div
                  className="px-3 py-2 rounded-2xl"
                  style={{ background: "var(--bg-alt)", border: "1px solid var(--border)" }}
                >
                  <div className="flex gap-1 items-center h-4">
                    {[0, 1, 2].map((i) => (
                      <span
                        key={i}
                        className="w-1.5 h-1.5 rounded-full"
                        style={{
                          background: "var(--accent)",
                          animation: `blink 1.2s ${i * 0.2}s infinite`,
                        }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* 输入区 */}
          <form
            onSubmit={handleSubmit}
            className="flex gap-2 p-3"
            style={{ borderTop: "1px solid var(--border)" }}
          >
            <input
              value={input}
              onChange={handleInputChange}
              placeholder="问点什么…"
              className="flex-1 text-sm outline-none px-3 py-2 rounded-lg"
              style={{
                background: "var(--bg-alt)",
                color: "var(--text)",
                border: "1px solid var(--border)",
                caretColor: "var(--accent)",
              }}
              disabled={isLoading}
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              className="w-9 h-9 rounded-lg flex items-center justify-center transition-opacity disabled:opacity-40"
              style={{ background: "var(--accent)" }}
            >
              <svg width="14" height="14" fill="none" stroke="white" strokeWidth="2.5" viewBox="0 0 24 24">
                <path d="M22 2L11 13M22 2L15 22l-4-9-9-4 20-7z" />
              </svg>
            </button>
          </form>
        </div>
      )}
    </>
  );
}
