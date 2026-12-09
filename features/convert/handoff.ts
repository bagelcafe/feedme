export type PromptChoice = "none" | "summary" | "ko" | "easy" | "custom";
export type LlmTarget = "chatgpt" | "claude";

export const PROMPT_PRESETS = {
  summary: { label: "요약해줘", text: "이 글을 요약해줘." },
  ko: { label: "한국어로 번역해줘", text: "이 글을 한국어로 번역해줘." },
  easy: { label: "쉽게 설명해줘", text: "이 글을 쉽게 설명해줘." },
} as const satisfies Record<string, { label: string; text: string }>;

/** The sentence placed before the body, or "" when no prompt applies. */
export function resolvePrompt(choice: PromptChoice, customText: string): string {
  if (choice === "none") return "";
  if (choice === "custom") return customText.trim();
  return PROMPT_PRESETS[choice].text;
}

export function composeWithPrompt(markdown: string, prompt: string): string {
  return prompt ? `${prompt}\n\n${markdown}` : markdown;
}

const LLM_URLS: Record<LlmTarget, { newChat: string; prefill: string }> = {
  chatgpt: { newChat: "https://chatgpt.com/", prefill: "https://chatgpt.com/?q=" },
  claude: { newChat: "https://claude.ai/new", prefill: "https://claude.ai/new?q=" },
};

/** Longest encoded address we hand to a prefill link; longer text goes through the clipboard. */
export const PREFILL_URL_LIMIT = 8000;

export type LlmOpenPlan = { mode: "prefill" | "clipboard"; url: string };

export function planLlmOpen(target: LlmTarget, text: string): LlmOpenPlan {
  const urls = LLM_URLS[target];
  const prefill = urls.prefill + encodeURIComponent(text);
  return prefill.length <= PREFILL_URL_LIMIT
    ? { mode: "prefill", url: prefill }
    : { mode: "clipboard", url: urls.newChat };
}

export function markdownFilename(title: string, host: string): string {
  const cleaned = title
    .replace(/[\\/:*?"<>|]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  const base = Array.from(cleaned || host).slice(0, 80).join("").trim();
  return `${base}.md`;
}
