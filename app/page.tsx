"use client";

import { useState, useEffect, useRef, useCallback } from "react";

// ── Types ──────────────────────────────────────────────────────────────
interface Garment {
  id: string;
  title: string;
  brand?: string;
  price: number;
  image_url: string;
}

type Phase = "idle" | "processing" | "result";

interface SuggestionCard {
  garment_id: string;
  reason: string;
}

interface StylistMessage {
  role: "user" | "assistant";
  content: string;
  suggestions?: SuggestionCard[];
  streaming?: boolean;
}

interface SessionContext {
  selected_garment: Garment | null;
  viewed_garment_ids: string[];
  last_feedback: { job_id: string | null; is_positive: boolean | null };
}

// ── Garment Card ───────────────────────────────────────────────────────
function GarmentCard({
  item,
  isSelected,
  onSelect,
  onView,
}: {
  item: Garment;
  isSelected: boolean;
  onSelect: (id: string) => void;
  onView: (id: string) => void;
}) {
  return (
    <div
      style={{
        background: "var(--bg-card)",
        borderRadius: 2,
        overflow: "hidden",
        transition: "transform 0.22s ease, box-shadow 0.22s ease",
      }}
      onMouseEnter={(e) => {
        onView(item.id);
        (e.currentTarget as HTMLDivElement).style.transform = "translateY(-4px)";
        (e.currentTarget as HTMLDivElement).style.boxShadow =
          "0 12px 36px rgba(28,25,23,0.1)";
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLDivElement).style.transform = "translateY(0)";
        (e.currentTarget as HTMLDivElement).style.boxShadow = "none";
      }}
    >
      <div
        style={{
          width: "100%",
          aspectRatio: "2/3",
          background: "var(--cream)",
          overflow: "hidden",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={item.image_url}
          alt={item.title}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            transition: "transform 0.5s ease",
            display: "block",
          }}
          onError={(e) => {
            (e.target as HTMLImageElement).src =
              "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='400' fill='%23ede4d4'%3E%3Crect width='300' height='400'/%3E%3C/svg%3E";
          }}
          onMouseEnter={(e) =>
            ((e.target as HTMLImageElement).style.transform = "scale(1.05)")
          }
          onMouseLeave={(e) =>
            ((e.target as HTMLImageElement).style.transform = "scale(1)")
          }
        />
      </div>
      <div style={{ padding: "9px 10px 11px" }}>
        <div
          style={{
            fontSize: "8.5px",
            fontWeight: 600,
            letterSpacing: "0.13em",
            textTransform: "uppercase",
            color: "var(--text-muted)",
            marginBottom: 3,
          }}
        >
          {item.brand || ""}
        </div>
        <div
          title={item.title}
          style={{
            fontSize: "0.78rem",
            color: "var(--text-head)",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            marginBottom: 3,
            lineHeight: 1.3,
          }}
        >
          {item.title}
        </div>
        <div
          style={{
            fontFamily: "var(--font-cormorant), serif",
            fontSize: "1rem",
            fontWeight: 500,
            color: "var(--text-head)",
            marginBottom: 9,
          }}
        >
          ₹{Number(item.price).toLocaleString("en-IN")}
        </div>
        <button
          onClick={() => onSelect(item.id)}
          style={{
            width: "100%",
            padding: "6px 0",
            fontFamily: "var(--font-jost), sans-serif",
            fontSize: "9.5px",
            fontWeight: 500,
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            border: isSelected ? "1px solid var(--gold)" : "1px solid #c8bfb4",
            background: isSelected ? "var(--gold)" : "transparent",
            color: isSelected ? "#fff" : "var(--text-body)",
            borderRadius: 1,
            cursor: "pointer",
            transition: "all 0.18s",
          }}
          onMouseEnter={(e) => {
            if (!isSelected) {
              (e.currentTarget as HTMLButtonElement).style.borderColor =
                "var(--text-head)";
              (e.currentTarget as HTMLButtonElement).style.background =
                "var(--text-head)";
              (e.currentTarget as HTMLButtonElement).style.color = "var(--bg)";
            }
          }}
          onMouseLeave={(e) => {
            if (!isSelected) {
              (e.currentTarget as HTMLButtonElement).style.borderColor =
                "#c8bfb4";
              (e.currentTarget as HTMLButtonElement).style.background =
                "transparent";
              (e.currentTarget as HTMLButtonElement).style.color =
                "var(--text-body)";
            }
          }}
        >
          {isSelected ? "✓ Selected" : "Try This On"}
        </button>
      </div>
    </div>
  );
}

// ── Inline Suggestion Card ─────────────────────────────────────────────
function StylistSuggestionCard({
  garment,
  reason,
  isSelected,
  onSelect,
  onView,
}: {
  garment: Garment;
  reason: string;
  isSelected: boolean;
  onSelect: (id: string) => void;
  onView: (id: string) => void;
}) {
  return (
    <div
      onMouseEnter={() => onView(garment.id)}
      style={{
        display: "flex",
        gap: 8,
        background: isSelected ? "rgba(184,147,90,0.06)" : "var(--bg)",
        border: isSelected
          ? "1px solid rgba(184,147,90,0.4)"
          : "1px solid var(--border)",
        borderRadius: 3,
        padding: "8px 9px",
        marginTop: 7,
        transition: "all 0.2s",
        cursor: "pointer",
      }}
      onClick={() => onSelect(garment.id)}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={garment.image_url}
        alt={garment.title}
        style={{
          width: 42,
          height: 56,
          objectFit: "cover",
          borderRadius: 2,
          flexShrink: 0,
          background: "var(--cream)",
        }}
        onError={(e) => {
          (e.target as HTMLImageElement).src =
            "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='42' height='56' fill='%23ede4d4'%3E%3Crect width='42' height='56'/%3E%3C/svg%3E";
        }}
      />
      <div style={{ flex: 1, minWidth: 0 }}>
        {garment.brand && (
          <div
            style={{
              fontSize: "7.5px",
              fontWeight: 600,
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              color: "var(--text-muted)",
              marginBottom: 2,
            }}
          >
            {garment.brand}
          </div>
        )}
        <div
          style={{
            fontSize: "0.7rem",
            color: "var(--text-head)",
            lineHeight: 1.3,
            marginBottom: 3,
            overflow: "hidden",
            display: "-webkit-box",
            WebkitLineClamp: 2 as number,
            WebkitBoxOrient: "vertical" as const,
          }}
        >
          {garment.title}
        </div>
        <div
          style={{
            fontFamily: "var(--font-cormorant), serif",
            fontSize: "0.85rem",
            fontWeight: 500,
            color: "var(--gold)",
            marginBottom: 4,
          }}
        >
          ₹{Number(garment.price).toLocaleString("en-IN")}
        </div>
        <div
          style={{
            fontSize: "0.65rem",
            color: "var(--text-muted)",
            lineHeight: 1.4,
            fontStyle: "italic",
          }}
        >
          {reason}
        </div>
      </div>
      {isSelected && (
        <div
          style={{
            width: 16,
            height: 16,
            borderRadius: "50%",
            background: "var(--gold)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            alignSelf: "flex-start",
            marginTop: 2,
          }}
        >
          <svg width="8" height="8" viewBox="0 0 12 12" fill="none">
            <path
              d="M2 6l3 3 5-5"
              stroke="#fff"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      )}
    </div>
  );
}

// ── Stylist Panel ──────────────────────────────────────────────────────
function StylistPanel({
  garments,
  sessionCtx,
  selectedGarmentId,
  onSelectGarment,
  onViewGarment,
  onSuggest,
  isOpen,
  onClose,
  isMobile,
}: {
  garments: Garment[];
  sessionCtx: SessionContext;
  selectedGarmentId: string | null;
  onSelectGarment: (id: string) => void;
  onViewGarment: (id: string) => void;
  onSuggest: (ids: string[]) => void;
  isOpen: boolean;
  onClose: () => void;
  isMobile: boolean;
}) {
  const [messages, setMessages] = useState<StylistMessage[]>([
    {
      role: "assistant",
      content:
        "Hello! I'm your AI stylist. Tell me about your style, occasion, or what you're looking for — I'll suggest pieces from the catalog and help you put together the perfect look.",
    },
  ]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const resizeTextarea = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 96) + "px";
  };

  const sendMessage = useCallback(async () => {
    const text = input.trim();
    if (!text || isStreaming) return;

    setInput("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";

    const history = messages
      .filter((m) => !m.streaming)
      .map((m) => ({ role: m.role, content: m.content }));

    const userMsg: StylistMessage = { role: "user", content: text };
    const assistantPlaceholder: StylistMessage = {
      role: "assistant",
      content: "",
      streaming: true,
    };

    setMessages((prev) => [...prev, userMsg, assistantPlaceholder]);
    setIsStreaming(true);

    abortRef.current = new AbortController();

    try {
      const res = await fetch("/api/stylist/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: abortRef.current.signal,
        body: JSON.stringify({
          message: text,
          history,
          context: {
            selected_garment: sessionCtx.selected_garment
              ? {
                  id: sessionCtx.selected_garment.id,
                  title: sessionCtx.selected_garment.title,
                  brand: sessionCtx.selected_garment.brand,
                  price: sessionCtx.selected_garment.price,
                }
              : null,
            viewed_garment_ids: sessionCtx.viewed_garment_ids.slice(-20),
            last_feedback: sessionCtx.last_feedback,
            catalog_summary: garments.slice(0, 50).map((g) => ({
              id: g.id,
              title: g.title,
              brand: g.brand,
              price: g.price,
            })),
          },
        }),
      });

      if (!res.ok) throw new Error(`API error ${res.status}`);

      const contentType = res.headers.get("content-type") || "";

      if (contentType.includes("text/event-stream")) {
        const reader = res.body!.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let accumulated = "";
        let finalSuggestions: SuggestionCard[] = [];

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          for (const line of lines) {
            if (!line.startsWith("data: ")) continue;
            const data = line.slice(6).trim();
            if (data === "[DONE]") break;
            try {
              const parsed = JSON.parse(data);
              if (parsed.token) {
                accumulated += parsed.token;
                // Strip the suggestion block from the live streaming display
                const liveText = accumulated
                  .replace(/__SUGGESTIONS__[\s\S]*?__END_SUGGESTIONS__/g, "")
                  .replace(/__SUGGESTIONS__[\s\S]*/g, "") // partial block mid-stream
                  .trim();
                setMessages((prev) => {
                  const next = [...prev];
                  next[next.length - 1] = {
                    role: "assistant",
                    content: liveText,
                    streaming: true,
                  };
                  return next;
                });
              }
              if (parsed.suggestions) {
                finalSuggestions = parsed.suggestions;
                // Push suggested IDs up to the catalog immediately
                onSuggest(parsed.suggestions.map((s: SuggestionCard) => s.garment_id));
              }
            } catch { /* ignore malformed SSE */ }
          }
        }

        const cleanedAccumulated = accumulated
          .replace(/__SUGGESTIONS__[\s\S]*?__END_SUGGESTIONS__/g, "")
          .trim();

        setMessages((prev) => {
          const next = [...prev];
          next[next.length - 1] = {
            role: "assistant",
            content: cleanedAccumulated,
            suggestions: finalSuggestions,
            streaming: false,
          };
          return next;
        });
      } else {
        const data = await res.json();
        setMessages((prev) => {
          const next = [...prev];
          next[next.length - 1] = {
            role: "assistant",
            content: data.message || data.content || "No response.",
            suggestions: data.suggestions || [],
            streaming: false,
          };
          return next;
        });
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name === "AbortError") return;
      const errorText =
        err instanceof Error && err.message.includes("502")
          ? "Stylist service is not yet available. The backend is being set up."
          : "Something went wrong. Please try again.";
      setMessages((prev) => {
        const next = [...prev];
        next[next.length - 1] = {
          role: "assistant",
          content: errorText,
          streaming: false,
        };
        return next;
      });
    } finally {
      setIsStreaming(false);
    }
  }, [input, isStreaming, messages, sessionCtx, garments]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const garmentMap = new Map(garments.map((g) => [g.id, g]));

  // On mobile: full-screen overlay drawer. On desktop: fixed left column.
  const panelStyle: React.CSSProperties = isMobile
    ? {
        position: "fixed",
        inset: 0,
        zIndex: 200,
        display: isOpen ? "flex" : "none",
        flexDirection: "column",
        background: "var(--bg)",
        width: "100%",
      }
    : {
        width: "20%",
        display: "flex",
        flexDirection: "column",
        borderRight: "1px solid var(--border)",
        background: "var(--bg)",
        position: "relative",
      };

  return (
    <div style={panelStyle}>
      {/* Header */}
      <div
        style={{
          padding: "14px 16px 13px",
          borderBottom: "1px solid var(--border)",
          background: "var(--cream)",
          flexShrink: 0,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 3,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
            <div
              style={{
                width: 7,
                height: 7,
                borderRadius: "50%",
                background: isStreaming ? "var(--gold)" : "#22c55e",
                boxShadow: isStreaming
                  ? "0 0 0 2px rgba(184,147,90,0.25)"
                  : "0 0 0 2px rgba(34,197,94,0.2)",
                transition: "all 0.3s",
              }}
            />
            <span
              style={{
                fontFamily: "var(--font-cormorant), serif",
                fontSize: "1rem",
                fontWeight: 600,
                color: "var(--text-head)",
                letterSpacing: "0.01em",
              }}
            >
              AI Stylist
            </span>
          </div>
          {/* Close button (mobile only) */}
          {isMobile && (
            <button
              onClick={onClose}
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                padding: 4,
                color: "var(--text-muted)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          )}
        </div>
        <p
          style={{
            fontSize: "0.68rem",
            color: "var(--text-muted)",
            lineHeight: 1.4,
          }}
        >
          Powered by Gemma 3 · Context-aware
        </p>

        {(sessionCtx.selected_garment || sessionCtx.last_feedback.is_positive !== null) && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 8 }}>
            {sessionCtx.selected_garment && (
              <span
                style={{
                  fontSize: "0.6rem",
                  fontWeight: 500,
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  background: "rgba(184,147,90,0.12)",
                  color: "var(--gold-dark)",
                  padding: "2px 6px",
                  borderRadius: 20,
                  maxWidth: "100%",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
                title={sessionCtx.selected_garment.title}
              >
                ✦ {sessionCtx.selected_garment.title}
              </span>
            )}
            {sessionCtx.last_feedback.is_positive !== null && (
              <span
                style={{
                  fontSize: "0.6rem",
                  fontWeight: 500,
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  background: sessionCtx.last_feedback.is_positive
                    ? "rgba(34,197,94,0.1)"
                    : "rgba(239,68,68,0.1)",
                  color: sessionCtx.last_feedback.is_positive ? "#16a34a" : "#dc2626",
                  padding: "2px 6px",
                  borderRadius: 20,
                }}
              >
                {sessionCtx.last_feedback.is_positive
                  ? "✓ Last try-on: good"
                  : "✗ Last try-on: poor"}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Messages */}
      <div
        style={{
          flex: 1,
          overflowY: "auto",
          padding: "14px 14px 8px",
          display: "flex",
          flexDirection: "column",
          gap: 12,
        }}
      >
        {messages.map((msg, idx) => (
          <div key={idx}>
            {msg.role === "user" ? (
              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <div
                  style={{
                    background: "var(--text-head)",
                    color: "var(--bg)",
                    borderRadius: "12px 12px 2px 12px",
                    padding: "8px 11px",
                    fontSize: "0.72rem",
                    lineHeight: 1.55,
                    maxWidth: "85%",
                    fontFamily: "var(--font-jost), sans-serif",
                  }}
                >
                  {msg.content}
                </div>
              </div>
            ) : (
              <div style={{ display: "flex", gap: 7, alignItems: "flex-start" }}>
                <div
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: "50%",
                    background: "var(--cream)",
                    border: "1px solid var(--border)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                    marginTop: 1,
                  }}
                >
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="var(--gold)" strokeWidth="2">
                    <path d="M12 2L2 7l10 5 10-5-10-5z" />
                    <path d="M2 17l10 5 10-5" />
                    <path d="M2 12l10 5 10-5" />
                  </svg>
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: "0.72rem",
                      color: "var(--text-body)",
                      lineHeight: 1.6,
                      fontFamily: "var(--font-jost), sans-serif",
                    }}
                  >
                    {msg.content}
                    {msg.streaming && (
                      <span
                        style={{
                          display: "inline-block",
                          width: 2,
                          height: 11,
                          background: "var(--gold)",
                          marginLeft: 2,
                          verticalAlign: "text-bottom",
                          animation: "cursorBlink 0.8s step-end infinite",
                        }}
                      />
                    )}
                  </div>
                  {!msg.streaming && msg.suggestions && msg.suggestions.length > 0 && (
                    <div style={{ marginTop: 2 }}>
                      {msg.suggestions.map((s) => {
                        const g = garmentMap.get(s.garment_id);
                        if (!g) return null;
                        return (
                          <StylistSuggestionCard
                            key={s.garment_id}
                            garment={g}
                            reason={s.reason}
                            isSelected={selectedGarmentId === s.garment_id}
                            onSelect={onSelectGarment}
                            onView={onViewGarment}
                          />
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}

        {isStreaming && messages[messages.length - 1]?.content === "" && (
          <div style={{ display: "flex", gap: 7, alignItems: "center" }}>
            <div
              style={{
                width: 22,
                height: 22,
                borderRadius: "50%",
                background: "var(--cream)",
                border: "1px solid var(--border)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="var(--gold)" strokeWidth="2">
                <path d="M12 2L2 7l10 5 10-5-10-5z" />
                <path d="M2 17l10 5 10-5" />
                <path d="M2 12l10 5 10-5" />
              </svg>
            </div>
            <div style={{ display: "flex", gap: 3, paddingTop: 4 }}>
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  style={{
                    width: 4,
                    height: 4,
                    borderRadius: "50%",
                    background: "var(--text-muted)",
                    display: "inline-block",
                    animation: `typingDot 1.2s ease-in-out ${i * 0.2}s infinite`,
                  }}
                />
              ))}
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input area */}
      <div
        style={{
          padding: "10px 12px 12px",
          borderTop: "1px solid var(--border)",
          background: "var(--cream)",
          flexShrink: 0,
        }}
      >
        <div
          style={{
            display: "flex",
            gap: 7,
            alignItems: "flex-end",
            background: "var(--bg)",
            border: "1px solid var(--border)",
            borderRadius: 6,
            padding: "7px 9px 7px 11px",
            transition: "border-color 0.2s",
          }}
          onFocusCapture={(e) => {
            (e.currentTarget as HTMLDivElement).style.borderColor = "var(--gold)";
          }}
          onBlurCapture={(e) => {
            (e.currentTarget as HTMLDivElement).style.borderColor = "var(--border)";
          }}
        >
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              resizeTextarea();
            }}
            onKeyDown={handleKeyDown}
            placeholder="Ask your stylist…"
            rows={1}
            style={{
              flex: 1,
              background: "transparent",
              border: "none",
              outline: "none",
              resize: "none",
              fontFamily: "var(--font-jost), sans-serif",
              fontSize: "0.72rem",
              color: "var(--text-body)",
              lineHeight: 1.5,
              minHeight: 20,
              maxHeight: 96,
              overflow: "hidden",
            }}
          />
          <button
            onClick={sendMessage}
            disabled={!input.trim() || isStreaming}
            style={{
              width: 26,
              height: 26,
              borderRadius: 4,
              background: input.trim() && !isStreaming ? "var(--text-head)" : "var(--border)",
              border: "none",
              cursor: input.trim() && !isStreaming ? "pointer" : "not-allowed",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
              transition: "background 0.18s",
            }}
          >
            <svg
              width="11"
              height="11"
              viewBox="0 0 24 24"
              fill="none"
              stroke={input.trim() && !isStreaming ? "var(--bg)" : "var(--text-muted)"}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="22" y1="2" x2="11" y2="13" />
              <polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          </button>
        </div>
        <p
          style={{
            fontSize: "0.58rem",
            color: "var(--text-muted)",
            marginTop: 5,
            opacity: 0.7,
            textAlign: "center",
          }}
        >
          ↵ send · shift+↵ newline
        </p>
      </div>
    </div>
  );
}

// ── Try-On Studio Panel ────────────────────────────────────────────────
function TryOnStudio({
  garments,
  selectedGarmentId,
  uploadedFile,
  previewUrl,
  dragOver,
  phase,
  resultUrl,
  feedbackStage,
  issueType,
  customComment,
  canStart,
  fileInputRef,
  onFileSelect,
  onDragOver,
  onDragLeave,
  onDrop,
  onStartTryOn,
  onCancelTryOn,
  onSendFeedbackGood,
  onNegativeFeedback,
  onSubmitNegative,
  onBackFeedback,
  onIssueTypeChange,
  onCustomCommentChange,
  isOpen,
  onClose,
  isMobile,
}: {
  garments: Garment[];
  selectedGarmentId: string | null;
  uploadedFile: File | null;
  previewUrl: string | null;
  dragOver: boolean;
  phase: Phase;
  resultUrl: string | null;
  feedbackStage: "buttons" | "negative" | "thanks";
  issueType: string;
  customComment: string;
  canStart: boolean;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onFileSelect: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onDragOver: (e: React.DragEvent) => void;
  onDragLeave: () => void;
  onDrop: (e: React.DragEvent) => void;
  onStartTryOn: () => void;
  onCancelTryOn: () => void;
  onSendFeedbackGood: () => void;
  onNegativeFeedback: () => void;
  onSubmitNegative: () => void;
  onBackFeedback: () => void;
  onIssueTypeChange: (v: string) => void;
  onCustomCommentChange: (v: string) => void;
  isOpen: boolean;
  onClose: () => void;
  isMobile: boolean;
}) {
  const panelStyle: React.CSSProperties = isMobile
    ? {
        position: "fixed",
        inset: 0,
        zIndex: 200,
        display: isOpen ? "flex" : "none",
        flexDirection: "column",
        background: "var(--bg-card)",
        width: "100%",
        overflowY: "auto",
      }
    : {
        width: "20%",
        display: "flex",
        flexDirection: "column",
        background: "var(--bg-card)",
      };

  return (
    <div style={panelStyle}>
      {/* Controls */}
      <div
        style={{
          padding: "18px 20px",
          borderBottom: "1px solid var(--border)",
          background: "var(--cream)",
          flexShrink: 0,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
          <p
            style={{
              fontFamily: "var(--font-cormorant), serif",
              fontSize: "1.05rem",
              fontWeight: 600,
              color: "var(--text-head)",
            }}
          >
            Try-On Studio
          </p>
          {isMobile && (
            <button
              onClick={onClose}
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                padding: 4,
                color: "var(--text-muted)",
                display: "flex",
                alignItems: "center",
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          )}
        </div>

        <span
          style={{
            fontSize: 9,
            fontWeight: 600,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            color: "var(--text-muted)",
            display: "block",
            marginBottom: 7,
          }}
        >
          Your Photo
        </span>

        {/* Upload zone */}
        <div
          onClick={() => fileInputRef.current?.click()}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          style={{
            border: dragOver ? "2px dashed var(--gold)" : "2px dashed var(--border)",
            borderRadius: 2,
            background: dragOver ? "#b8935a08" : "var(--bg)",
            cursor: "pointer",
            transition: "all 0.2s",
            overflow: "hidden",
            position: "relative",
            minHeight: previewUrl ? 130 : 100,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {!previewUrl ? (
            <div style={{ textAlign: "center", padding: 18 }}>
              <div style={{ color: "var(--text-muted)", marginBottom: 6 }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="17 8 12 3 7 8" />
                  <line x1="12" y1="3" x2="12" y2="15" />
                </svg>
              </div>
              <p style={{ fontSize: 11, color: "var(--text-muted)", lineHeight: 1.5 }}>
                Drag & drop or click to upload
              </p>
              <p style={{ fontSize: 10, color: "var(--text-muted)", opacity: 0.6, marginTop: 3 }}>
                Front-facing · JPG, PNG, WEBP
              </p>
            </div>
          ) : (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt="Your photo"
                style={{ width: "100%", maxHeight: 140, objectFit: "cover", display: "block" }}
              />
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  background: "rgba(28,25,23,0.4)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  opacity: 0,
                  transition: "opacity 0.2s",
                }}
                onMouseEnter={(e) => ((e.currentTarget as HTMLDivElement).style.opacity = "1")}
                onMouseLeave={(e) => ((e.currentTarget as HTMLDivElement).style.opacity = "0")}
              >
                <span style={{ fontSize: 10, letterSpacing: "0.12em", textTransform: "uppercase", color: "#fff", fontWeight: 500 }}>
                  Change Photo
                </span>
              </div>
            </>
          )}
        </div>
        <input ref={fileInputRef} type="file" accept="image/*" style={{ display: "none" }} onChange={onFileSelect} />

        <p
          style={{
            fontSize: 11,
            color: selectedGarmentId ? "var(--gold)" : "var(--text-muted)",
            marginTop: 9,
            minHeight: 15,
          }}
        >
          {selectedGarmentId
            ? "✓ Garment selected — ready to try on"
            : "← Select a garment from the catalog"}
        </p>

        <div style={{ display: "flex", gap: 8, marginTop: 11 }}>
          {(phase === "processing" || phase === "result") && (
            <button
              onClick={onCancelTryOn}
              style={{
                padding: "9px 12px",
                fontFamily: "var(--font-jost), sans-serif",
                fontSize: 10,
                fontWeight: 500,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                border: "1px solid #fca5a5",
                color: "#ef4444",
                background: "transparent",
                borderRadius: 2,
                cursor: "pointer",
                transition: "background 0.2s",
              }}
              onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.background = "#fef2f2")}
              onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.background = "transparent")}
            >
              Clear
            </button>
          )}
          <button
            onClick={onStartTryOn}
            disabled={!canStart}
            style={{
              flex: 1,
              padding: "9px 0",
              fontFamily: "var(--font-jost), sans-serif",
              fontSize: 10,
              fontWeight: 600,
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              background: "var(--text-head)",
              color: "var(--bg)",
              border: "none",
              borderRadius: 2,
              cursor: canStart ? "pointer" : "not-allowed",
              opacity: canStart ? 1 : 0.3,
              transition: "opacity 0.2s",
            }}
          >
            Try It On
          </button>
        </div>
      </div>

      {/* Result display */}
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: 20,
          textAlign: "center",
          overflowY: "auto",
        }}
      >
        {phase === "idle" && (
          <div>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: "50%",
                background: "var(--cream)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 12px",
              }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="1.5">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 8v4l3 3" />
              </svg>
            </div>
            <p style={{ fontSize: 12, color: "var(--text-muted)", lineHeight: 1.6, maxWidth: 170 }}>
              Upload your photo and select a garment to see the AI result
            </p>
          </div>
        )}

        {phase === "processing" && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
            <div
              className="spinner"
              style={{
                width: 34,
                height: 34,
                borderRadius: "50%",
                border: "2px solid var(--border)",
                borderTopColor: "var(--gold)",
              }}
            />
            <p style={{ fontSize: 12, color: "var(--text-muted)" }}>Processing try-on…</p>
            <p style={{ fontSize: 10, color: "var(--text-muted)", opacity: 0.6 }}>Usually takes ~3 minutes</p>
          </div>
        )}

        {phase === "result" && resultUrl && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={resultUrl}
              alt="VTON Result"
              className="fade-in"
              style={{ width: "100%", borderRadius: 2, objectFit: "contain", maxHeight: "58vh" }}
            />
            <div style={{ marginTop: 14, width: "100%" }}>
              <p style={{ fontSize: 11, color: "var(--text-muted)", textAlign: "center", marginBottom: 9 }}>
                How does the result look?
              </p>

              {feedbackStage === "buttons" && (
                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    onClick={onSendFeedbackGood}
                    style={{
                      flex: 1, padding: 7,
                      fontFamily: "var(--font-jost), sans-serif", fontSize: 12, fontWeight: 500,
                      borderRadius: 2, cursor: "pointer",
                      border: "1px solid var(--border)", background: "var(--bg)", color: "var(--text-body)",
                      transition: "all 0.2s",
                    }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "#ecfdf5"; (e.currentTarget as HTMLButtonElement).style.borderColor = "#6ee7b7"; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "var(--bg)"; (e.currentTarget as HTMLButtonElement).style.borderColor = "var(--border)"; }}
                  >
                    👍 Good
                  </button>
                  <button
                    onClick={onNegativeFeedback}
                    style={{
                      flex: 1, padding: 7,
                      fontFamily: "var(--font-jost), sans-serif", fontSize: 12, fontWeight: 500,
                      borderRadius: 2, cursor: "pointer",
                      border: "1px solid var(--border)", background: "var(--bg)", color: "var(--text-body)",
                      transition: "all 0.2s",
                    }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "#fef2f2"; (e.currentTarget as HTMLButtonElement).style.borderColor = "#fca5a5"; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "var(--bg)"; (e.currentTarget as HTMLButtonElement).style.borderColor = "var(--border)"; }}
                  >
                    👎 Bad
                  </button>
                </div>
              )}

              {feedbackStage === "negative" && (
                <div style={{ textAlign: "left" }}>
                  <span style={{ fontSize: 10, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: 5, display: "block" }}>
                    What went wrong?
                  </span>
                  <select
                    value={issueType}
                    onChange={(e) => onIssueTypeChange(e.target.value)}
                    style={{
                      width: "100%", padding: "7px 9px",
                      fontFamily: "var(--font-jost), sans-serif", fontSize: 12,
                      border: "1px solid var(--border)", borderRadius: 2,
                      background: "var(--bg)", color: "var(--text-body)", marginBottom: 9, outline: "none",
                    }}
                  >
                    <option value="blurry">Image is blurry or distorted</option>
                    <option value="bad_pose">Body pose looks unnatural</option>
                    <option value="garment_mismatch">Garment doesn&apos;t fit right</option>
                    <option value="other">Other (Please specify)</option>
                  </select>
                  {issueType === "other" && (
                    <textarea
                      value={customComment}
                      onChange={(e) => onCustomCommentChange(e.target.value)}
                      placeholder="Tell us what went wrong..."
                      rows={3}
                      style={{
                        width: "100%", padding: "7px 9px",
                        fontFamily: "var(--font-jost), sans-serif", fontSize: 12,
                        border: "1px solid var(--border)", borderRadius: 2,
                        background: "var(--bg)", color: "var(--text-body)", marginBottom: 9, outline: "none", resize: "vertical",
                      }}
                    />
                  )}
                  <div style={{ display: "flex", gap: 8 }}>
                    <button
                      onClick={onBackFeedback}
                      style={{
                        flex: 1, padding: 8,
                        fontFamily: "var(--font-jost), sans-serif", fontSize: 10, fontWeight: 500,
                        letterSpacing: "0.1em", textTransform: "uppercase",
                        border: "1px solid var(--border)", background: "transparent", color: "var(--text-muted)",
                        borderRadius: 2, cursor: "pointer",
                      }}
                    >
                      Back
                    </button>
                    <button
                      onClick={onSubmitNegative}
                      style={{
                        flex: 2, padding: 8,
                        fontFamily: "var(--font-jost), sans-serif", fontSize: 10, fontWeight: 600,
                        letterSpacing: "0.1em", textTransform: "uppercase",
                        background: "var(--text-head)", color: "#fff", border: "none",
                        borderRadius: 2, cursor: "pointer", transition: "opacity 0.2s",
                      }}
                      onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.opacity = "0.8")}
                      onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.opacity = "1")}
                    >
                      Submit
                    </button>
                  </div>
                </div>
              )}

              {feedbackStage === "thanks" && (
                <p style={{ fontSize: 12, color: "#059669", fontWeight: 500, textAlign: "center", marginTop: 10 }}>
                  ✓ Thanks for your feedback
                </p>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────
export default function Home() {
  const [garments, setGarments] = useState<Garment[]>([]);
  const [garmentLoading, setGarmentLoading] = useState(true);
  const [garmentError, setGarmentError] = useState(false);

  const [selectedGarmentId, setSelectedGarmentId] = useState<string | null>(null);
  const [viewedGarmentIds, setViewedGarmentIds] = useState<string[]>([]);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const [phase, setPhase] = useState<Phase>("idle");
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [currentJobId, setCurrentJobId] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [feedbackStage, setFeedbackStage] = useState<"buttons" | "negative" | "thanks">("buttons");
  const [issueType, setIssueType] = useState("blurry");
  const [customComment, setCustomComment] = useState("");
  const [lastFeedback, setLastFeedback] = useState<{ job_id: string | null; is_positive: boolean | null }>({
    job_id: null,
    is_positive: null,
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  // ── Responsive state ──
  const [isMobile, setIsMobile] = useState(false);
  const [mobilePanelOpen, setMobilePanelOpen] = useState<"stylist" | "tryon" | null>(null);
  const [aiSuggestedIds, setAiSuggestedIds] = useState<string[]>([]);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  // Prevent body scroll when a mobile panel is open
  useEffect(() => {
    if (isMobile && mobilePanelOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => { document.body.style.overflow = ""; };
  }, [isMobile, mobilePanelOpen]);

  const selectedGarment = garments.find((g) => g.id === selectedGarmentId) ?? null;
  const sessionCtx: SessionContext = {
    selected_garment: selectedGarment,
    viewed_garment_ids: viewedGarmentIds,
    last_feedback: lastFeedback,
  };

  const handleViewGarment = useCallback((id: string) => {
    setViewedGarmentIds((prev) => {
      if (prev.includes(id)) return prev;
      return [...prev, id];
    });
  }, []);

  useEffect(() => {
    async function fetchGarments() {
      try {
        const res = await fetch("/api/garments?limit=100");
        const result = await res.json();
        if (result?.data?.length) {
          setGarments(result.data);
        } else {
          setGarmentError(true);
        }
      } catch {
        setGarmentError(true);
      } finally {
        setGarmentLoading(false);
      }
    }
    fetchGarments();
  }, []);

  const applyFile = useCallback((file: File) => {
    setUploadedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) applyFile(e.target.files[0]);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith("image/")) applyFile(file);
  };

  const canStart = !!uploadedFile && !!selectedGarmentId;

  const startTryOn = async () => {
    if (!uploadedFile || !selectedGarmentId) return;
    setPhase("processing");
    resetFeedback();
    const formData = new FormData();
    formData.append("file", uploadedFile);
    formData.append("garment_id", selectedGarmentId);
    try {
      const res = await fetch("/api/tryon/submit", { method: "POST", body: formData });
      const job = await res.json();
      setCurrentJobId(job.id);
      startPolling(job.id);
    } catch {
      alert("Failed to submit job. Check that the API is running.");
      setPhase("idle");
    }
  };

  const startPolling = (jobId: string) => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(async () => {
      try {
        const res = await fetch(`/api/tryon/status/${jobId}`);
        const result = await res.json();
        if (result.status === "completed") {
          clearInterval(pollRef.current!);
          setResultUrl(result.result_image_url);
          setPhase("result");
        } else if (result.status === "failed") {
          clearInterval(pollRef.current!);
          alert("AI processing failed. Please try again.");
          setPhase("idle");
        }
      } catch (e) {
        console.error("Polling error", e);
      }
    }, 3000);
  };

  const cancelTryOn = () => {
    if (pollRef.current) clearInterval(pollRef.current);
    setCurrentJobId(null);
    setResultUrl(null);
    setPhase("idle");
  };

  useEffect(() => {
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, []);

  const resetFeedback = () => {
    setFeedbackStage("buttons");
    setIssueType("blurry");
    setCustomComment("");
  };

  const sendFeedback = async (isPositive: boolean) => {
    try {
      await fetch("/api/tryon/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          job_id: currentJobId,
          is_positive: isPositive,
          issue_type: isPositive ? null : issueType,
          custom_comment: !isPositive && issueType === "other" ? customComment : null,
        }),
      });
      setFeedbackStage("thanks");
      setLastFeedback({ job_id: currentJobId, is_positive: isPositive });
    } catch (err) {
      console.error("Feedback error", err);
    }
  };

  return (
    <>
      <style>{`
        @keyframes cursorBlink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0; }
        }
        @keyframes typingDot {
          0%, 60%, 100% { transform: translateY(0); opacity: 0.4; }
          30% { transform: translateY(-4px); opacity: 1; }
        }
      `}</style>

      {/* Navbar */}
      <header
        style={{
          height: 52,
          background: "var(--bg)",
          borderBottom: "1px solid var(--border)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 16px",
          zIndex: 10,
          flexShrink: 0,
        }}
      >
        <a href="/" style={{ display: "flex", alignItems: "center", gap: 7, textDecoration: "none" }}>
          <span
            style={{
              fontFamily: "var(--font-cormorant), serif",
              fontWeight: 600,
              fontSize: "1.25rem",
              color: "var(--text-head)",
            }}
          >
            StyleMe
          </span>
          <span
            style={{
              fontSize: 9,
              fontWeight: 600,
              letterSpacing: "0.1em",
              background: "var(--gold)",
              color: "#fff",
              padding: "2px 5px",
              borderRadius: 3,
            }}
          >
            AI
          </span>
        </a>

        {/* Desktop nav */}
        {!isMobile && (
          <nav style={{ display: "flex", gap: 4 }}>
            {["Stylist", "Wardrobe"].map((label) => (
              <a
                key={label}
                href="#"
                style={{
                  fontSize: "0.8rem", fontWeight: 500, color: "var(--text-muted)",
                  textDecoration: "none", padding: "5px 14px", borderRadius: 20, transition: "all 0.2s",
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLAnchorElement).style.color = "var(--text-head)";
                  (e.currentTarget as HTMLAnchorElement).style.background = "var(--cream)";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLAnchorElement).style.color = "var(--text-muted)";
                  (e.currentTarget as HTMLAnchorElement).style.background = "transparent";
                }}
              >
                {label}
              </a>
            ))}
            <a
              href="/"
              style={{
                fontSize: "0.8rem", fontWeight: 500, color: "#fff",
                textDecoration: "none", padding: "5px 14px", borderRadius: 20,
                background: "var(--text-head)", display: "flex", alignItems: "center", gap: 5,
              }}
            >
              Try On{" "}
              <span style={{ fontSize: 8, fontWeight: 700, letterSpacing: "0.1em", background: "rgba(255,255,255,0.2)", padding: "1px 4px", borderRadius: 2 }}>
                BETA
              </span>
            </a>
          </nav>
        )}

        {/* Mobile nav — icon buttons */}
        {isMobile && (
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            {/* Stylist button */}
            <button
              onClick={() => setMobilePanelOpen("stylist")}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 5,
                padding: "5px 10px",
                borderRadius: 20,
                border: "1px solid var(--border)",
                background: "var(--cream)",
                cursor: "pointer",
                fontFamily: "var(--font-jost), sans-serif",
                fontSize: "0.72rem",
                fontWeight: 500,
                color: "var(--text-head)",
              }}
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--gold)" strokeWidth="2">
                <path d="M12 2L2 7l10 5 10-5-10-5z" />
                <path d="M2 17l10 5 10-5" />
                <path d="M2 12l10 5 10-5" />
              </svg>
              Stylist
            </button>
            {/* Try-On button */}
            <button
              onClick={() => setMobilePanelOpen("tryon")}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 5,
                padding: "5px 10px",
                borderRadius: 20,
                border: "none",
                background: "var(--text-head)",
                cursor: "pointer",
                fontFamily: "var(--font-jost), sans-serif",
                fontSize: "0.72rem",
                fontWeight: 600,
                color: "#fff",
              }}
            >
              Try On
              <span style={{ fontSize: 7, fontWeight: 700, letterSpacing: "0.1em", background: "rgba(255,255,255,0.2)", padding: "1px 4px", borderRadius: 2 }}>
                BETA
              </span>
            </button>
          </div>
        )}
      </header>

      {/* Main layout */}
      <div
        style={{
          display: "flex",
          height: "calc(100vh - 52px)",
          overflow: "hidden",
        }}
      >
        {/* ── Left: AI Stylist — desktop only inline ── */}
        <StylistPanel
          garments={garments}
          sessionCtx={sessionCtx}
          selectedGarmentId={selectedGarmentId}
          onSelectGarment={(id) => setSelectedGarmentId(id)}
          onViewGarment={handleViewGarment}
          onSuggest={(ids) => setAiSuggestedIds(ids)}
          isOpen={mobilePanelOpen === "stylist"}
          onClose={() => setMobilePanelOpen(null)}
          isMobile={isMobile}
        />

        {/* ── Middle: Catalog ── */}
        <div
          style={{
            flex: 1,
            padding: isMobile ? "14px 12px" : "18px 22px",
            overflowY: "auto",
            borderRight: isMobile ? "none" : "1px solid var(--border)",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "baseline",
              gap: 12,
              marginBottom: 16,
              flexWrap: "wrap",
            }}
          >
            <h1
              style={{
                fontFamily: "var(--font-cormorant), serif",
                fontSize: isMobile ? "1.3rem" : "1.55rem",
                fontWeight: 400,
                color: "var(--text-head)",
                lineHeight: 1,
              }}
            >
              The Catalog
            </h1>
            <span style={{ fontSize: "0.76rem", color: "var(--text-muted)" }}>
              Select any piece to try it on instantly with AI
            </span>
          </div>

          {/* ── Derived arrays for split catalog ── */}
          {(() => {
            const suggestedSet = new Set(aiSuggestedIds);
            const suggestedGarments = aiSuggestedIds
              .map((id) => garments.find((g) => g.id === id))
              .filter(Boolean) as Garment[];
            const remainingGarments = garments.filter((g) => !suggestedSet.has(g.id));

            const gridStyle: React.CSSProperties = {
              display: "grid",
              gridTemplateColumns: isMobile
                ? "repeat(2, 1fr)"
                : "repeat(auto-fill, minmax(155px, 1fr))",
              gap: isMobile ? 8 : 10,
            };

            const renderCard = (item: Garment) => (
              <GarmentCard
                key={item.id}
                item={item}
                isSelected={selectedGarmentId === item.id}
                onSelect={(id) => {
                  setSelectedGarmentId(id);
                  if (isMobile) setMobilePanelOpen("tryon");
                }}
                onView={handleViewGarment}
              />
            );

            return (
              <>
                {/* Loading / error states */}
                {garmentLoading && (
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: 200, gap: 12 }}>
                    <div className="spinner" style={{ width: 26, height: 26, borderRadius: "50%", border: "2px solid var(--border)", borderTopColor: "var(--gold)" }} />
                    <span style={{ fontSize: 12, color: "var(--text-muted)" }}>Loading catalog…</span>
                  </div>
                )}
                {garmentError && (
                  <p style={{ textAlign: "center", color: "#ef4444", fontSize: 13 }}>
                    Could not load catalog. Check API connection.
                  </p>
                )}
                {!garmentLoading && !garmentError && garments.length === 0 && (
                  <p style={{ textAlign: "center", color: "var(--text-muted)", fontSize: 13 }}>
                    No garments found.
                  </p>
                )}

                {/* ── Stylist Picks section ── */}
                {suggestedGarments.length > 0 && (
                  <div style={{ marginBottom: 24 }}>
                    <div style={{
                      display: "flex", alignItems: "center", gap: 8,
                      marginBottom: 12, paddingBottom: 8,
                      borderBottom: "1px solid var(--border)",
                    }}>
                      <span style={{ fontSize: "0.65rem", letterSpacing: "0.14em", textTransform: "uppercase", fontWeight: 600, color: "var(--gold)" }}>
                        ✦ Stylist Picks
                      </span>
                      <span style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>
                        recommended for you
                      </span>
                      <button
                        onClick={() => setAiSuggestedIds([])}
                        style={{
                          marginLeft: "auto", background: "none", border: "none",
                          cursor: "pointer", fontSize: 11, color: "var(--text-muted)",
                          padding: "2px 6px", borderRadius: 2,
                        }}
                        title="Clear stylist picks"
                      >
                        ✕ clear
                      </button>
                    </div>
                    <div style={gridStyle}>
                      {suggestedGarments.map(renderCard)}
                    </div>
                  </div>
                )}

                {/* ── Full catalog section ── */}
                {!garmentLoading && (
                  <div>
                    {suggestedGarments.length > 0 && (
                      <div style={{
                        display: "flex", alignItems: "center", gap: 8,
                        marginBottom: 12, paddingBottom: 8,
                        borderBottom: "1px solid var(--border)",
                      }}>
                        <span style={{ fontSize: "0.65rem", letterSpacing: "0.14em", textTransform: "uppercase", fontWeight: 600, color: "var(--text-muted)" }}>
                          Explore the Catalog
                        </span>
                      </div>
                    )}
                    <div style={gridStyle}>
                      {remainingGarments.map(renderCard)}
                    </div>
                  </div>
                )}
              </>
            );
          })()}
        </div>

        {/* ── Right: Try-On Studio — desktop only inline ── */}
        <TryOnStudio
          garments={garments}
          selectedGarmentId={selectedGarmentId}
          uploadedFile={uploadedFile}
          previewUrl={previewUrl}
          dragOver={dragOver}
          phase={phase}
          resultUrl={resultUrl}
          feedbackStage={feedbackStage}
          issueType={issueType}
          customComment={customComment}
          canStart={canStart}
          fileInputRef={fileInputRef}
          onFileSelect={handleFileSelect}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onStartTryOn={startTryOn}
          onCancelTryOn={cancelTryOn}
          onSendFeedbackGood={() => sendFeedback(true)}
          onNegativeFeedback={() => setFeedbackStage("negative")}
          onSubmitNegative={() => sendFeedback(false)}
          onBackFeedback={() => setFeedbackStage("buttons")}
          onIssueTypeChange={setIssueType}
          onCustomCommentChange={setCustomComment}
          isOpen={mobilePanelOpen === "tryon"}
          onClose={() => setMobilePanelOpen(null)}
          isMobile={isMobile}
        />
      </div>
    </>
  );
}