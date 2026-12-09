"use client";

import {
  ArrowUpRightIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  ClipboardIcon,
  CopyIcon,
  DownloadIcon,
  GlobeIcon,
  MessageCircleIcon,
  PlusIcon,
  SparklesIcon,
  UserIcon,
} from "lucide-react";
import { type ReactNode, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

import type { ConvertedPage } from "../extract";
import {
  composeWithPrompt,
  type LlmTarget,
  markdownFilename,
  planLlmOpen,
  PROMPT_PRESETS,
  type PromptChoice,
  resolvePrompt,
} from "../handoff";
import { MarkdownView } from "./markdown-view";

const CHOICES: { value: PromptChoice; label: string }[] = [
  { value: "none", label: "없음" },
  ...Object.entries(PROMPT_PRESETS).map(([value, preset]) => ({ value: value as PromptChoice, label: preset.label })),
  { value: "custom", label: "직접 입력" },
];

const TARGET_NAMES: Record<LlmTarget, string> = { chatgpt: "ChatGPT", claude: "Claude" };

/** Write to the clipboard; on refusal tell the user instead of failing silently. */
async function writeClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    toast.error("클립보드에 복사하지 못했습니다", { description: "브라우저가 클립보드 접근을 막았습니다. 다시 시도해 주세요." });
    return false;
  }
}

export type ResultDocumentProps = {
  page: ConvertedPage;
  /** When set, the host name links to the original page. */
  sourceUrl?: string;
  /** Extra actions rendered beside the copy button. */
  actions?: ReactNode;
};

/** A converted article with its copy/download/LLM handoff actions and prompt choice. */
export function ResultDocument({ page, sourceUrl, actions }: ResultDocumentProps) {
  const [choice, setChoice] = useState<PromptChoice>("none");
  const [customText, setCustomText] = useState("");
  const [promptOpen, setPromptOpen] = useState(false);
  const prompt = resolvePrompt(choice, customText);
  const [copied, setCopied] = useState(false);
  const chosenLabel = CHOICES.find((c) => c.value === choice)?.label;

  async function copy() {
    if (!(await writeClipboard(composeWithPrompt(page.markdown, prompt)))) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
    toast.success(prompt ? "프롬프트와 함께 복사했습니다" : "Markdown을 복사했습니다", {
      description: prompt
        ? `"${prompt}" + 본문 ${page.markdown.length.toLocaleString("ko-KR")}자`
        : `${page.markdown.length.toLocaleString("ko-KR")}자`,
    });
  }

  function download() {
    const filename = markdownFilename(page.title, page.host);
    const href = URL.createObjectURL(new Blob([page.markdown], { type: "text/markdown;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = href;
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
    toast.success("파일을 내려받았습니다", { description: filename });
  }

  async function openIn(target: LlmTarget) {
    const text = composeWithPrompt(page.markdown, prompt);
    const plan = planLlmOpen(target, text);
    const copied = plan.mode === "clipboard" && (await writeClipboard(text));
    window.open(plan.url, "_blank", "noopener");
    if (copied) {
      toast("글이 길어서 클립보드에 복사했습니다", {
        icon: <ClipboardIcon className="size-4" />,
        description: `${TARGET_NAMES[target]} 새 대화에서 Ctrl/⌘+V로 붙여넣어 이어가세요.`,
        duration: 7000,
      });
    }
  }

  return (
    <article className="flex flex-col">
      <header className="flex flex-col gap-2.5 border-y border-border pt-5.5 pb-4.5">
        <h2 className="text-[1.375rem] leading-snug font-bold tracking-tight text-pretty">{page.title}</h2>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex flex-wrap gap-x-3 gap-y-1 text-[13px] text-muted-foreground">
            {page.author && (
              <span className="inline-flex items-center gap-1">
                <UserIcon className="size-3.5" />
                {page.author}
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <GlobeIcon className="size-3.5" />
              {sourceUrl ? (
                <a href={sourceUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-3">
                  {page.host}
                </a>
              ) : (
                page.host
              )}
            </span>
          </p>
          <div className="ml-auto flex items-center gap-2">
            {actions}
          <div className="inline-flex" data-slot="button-group">
            <Button variant="outline" size="sm" className="rounded-r-none" onClick={copy}>
              {copied ? <SparklesIcon /> : <CopyIcon />}
              {copied ? "복사됨" : "복사하기"}
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={<Button variant="outline" size="icon-sm" className="-ml-px rounded-l-none" aria-label="다른 내보내기" />}
              >
                <ChevronDownIcon />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem onClick={download}>
                  <DownloadIcon />
                  .md 파일 다운로드
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuLabel>
                    {prompt ? (
                      <>
                        프롬프트: <span className="font-medium text-foreground">{prompt}</span>
                      </>
                    ) : (
                      "프롬프트 없이 열기"
                    )}
                  </DropdownMenuLabel>
                  {(["chatgpt", "claude"] as const).map((target) => (
                    <DropdownMenuItem key={target} onClick={() => openIn(target)}>
                      <MessageCircleIcon />
                      {TARGET_NAMES[target]}로 열기
                      <ArrowUpRightIcon className="ml-auto" />
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          </div>
        </div>

        <Collapsible open={promptOpen} onOpenChange={setPromptOpen} className="flex flex-col gap-2.5">
          <CollapsibleTrigger
            render={<Button variant="ghost" size="sm" className="-ml-2 self-start font-normal text-muted-foreground" />}
          >
            {promptOpen || choice === "none" ? <PlusIcon /> : <SparklesIcon />}
            {promptOpen || choice === "none" ? (
              "프롬프트 추가하기"
            ) : (
              <>
                프롬프트: <span className="font-medium text-foreground">{chosenLabel}</span>
              </>
            )}
            <ChevronRightIcon className={promptOpen ? "rotate-90 transition-transform" : "transition-transform"} />
          </CollapsibleTrigger>
          <CollapsibleContent className="flex flex-col gap-2">
            <ToggleGroup
              aria-label="프롬프트"
              variant="outline"
              size="sm"
              className="flex-wrap"
              value={[choice]}
              onValueChange={(values) => {
                const next = values[0] as PromptChoice | undefined;
                if (next) setChoice(next);
              }}
            >
              {CHOICES.map((c) => (
                <ToggleGroupItem
                  key={c.value}
                  value={c.value}
                  className="rounded-full px-3 aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                >
                  {c.label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            {choice === "custom" && (
              <Input
                autoFocus
                aria-label="직접 입력한 프롬프트"
                placeholder="예: 핵심 주장 세 가지와 반론을 정리해줘"
                value={customText}
                onChange={(e) => setCustomText(e.target.value)}
                className="max-w-[520px]"
              />
            )}
            <p className="text-xs text-muted-foreground">
              복사하기와 ChatGPT·Claude로 열기에서 본문 앞에 붙습니다. .md 파일에는 붙지 않습니다.
            </p>
          </CollapsibleContent>
        </Collapsible>
      </header>

      <div className="pt-6.5 pb-8">
        <MarkdownView markdown={page.markdown} />
      </div>
    </article>
  );
}
