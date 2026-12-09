"use client";

import {
  ArrowRightIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  ClipboardIcon,
  CopyIcon,
  DownloadIcon,
  GlobeIcon,
  Loader2Icon,
  MessageCircleIcon,
  PlusIcon,
  SparklesIcon,
  CircleAlertIcon,
  UserIcon,
  XIcon,
  ArrowUpRightIcon,
} from "lucide-react";
import { type FormEvent, useRef, useState } from "react";
import { toast } from "sonner";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

import type { ConvertedPage, ConvertFailure } from "../extract";
import {
  composeWithPrompt,
  type LlmTarget,
  markdownFilename,
  planLlmOpen,
  PROMPT_PRESETS,
  type PromptChoice,
  resolvePrompt,
} from "../handoff";
import { normalizeUrl } from "../url";
import { MarkdownView } from "./markdown-view";

type ViewState =
  | { kind: "idle" }
  | { kind: "invalid" }
  | { kind: "loading" }
  | { kind: "failed"; reason: ConvertFailure }
  | { kind: "result"; page: ConvertedPage };

const FAILURES: Record<ConvertFailure, { title: string; description: string }> = {
  unreachable: {
    title: "페이지에 접근할 수 없습니다",
    description: "로그인이 필요하거나 외부 요청을 막아 둔 페이지입니다. 다른 주소로 다시 시도해 주세요.",
  },
  "not-html": {
    title: "웹 페이지가 아닙니다",
    description: "PDF나 이미지 같은 파일은 변환할 수 없습니다. 본문이 있는 HTML 페이지 주소를 넣어 주세요.",
  },
  empty: {
    title: "본문을 찾지 못했습니다",
    description: "페이지는 열렸지만 추출할 본문이 없습니다. 내용이 스크립트로만 그려지는 페이지일 수 있습니다.",
  },
  timeout: {
    title: "응답이 너무 늦습니다",
    description: "15초 안에 페이지를 받지 못했습니다. 잠시 뒤 다시 시도해 주세요.",
  },
};

const CHOICES: { value: PromptChoice; label: string }[] = [
  { value: "none", label: "없음" },
  ...Object.entries(PROMPT_PRESETS).map(([value, preset]) => ({ value: value as PromptChoice, label: preset.label })),
  { value: "custom", label: "직접 입력" },
];

const TARGET_NAMES: Record<LlmTarget, string> = { chatgpt: "ChatGPT", claude: "Claude" };

export function Converter() {
  const [input, setInput] = useState("");
  const [view, setView] = useState<ViewState>({ kind: "idle" });
  const [choice, setChoice] = useState<PromptChoice>("none");
  const [customText, setCustomText] = useState("");
  const [promptOpen, setPromptOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const request = useRef(0);

  const loading = view.kind === "loading";
  const prompt = resolvePrompt(choice, customText);

  function resetPrompt() {
    setChoice("none");
    setCustomText("");
    setPromptOpen(false);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const url = normalizeUrl(input);
    if (!url) {
      setView({ kind: "invalid" });
      return;
    }
    setInput(url);
    resetPrompt();
    setView({ kind: "loading" });
    const id = ++request.current;

    let next: ViewState;
    try {
      const response = await fetch("/api/convert", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = (await response.json()) as
        | { ok: true; page: ConvertedPage }
        | { ok: false; reason: ConvertFailure | "invalid-url" };
      if (data.ok) next = { kind: "result", page: data.page };
      else if (data.reason === "invalid-url") next = { kind: "invalid" };
      else next = { kind: "failed", reason: data.reason };
    } catch {
      next = { kind: "failed", reason: "unreachable" };
    }
    if (id === request.current) setView(next);
  }

  function clear() {
    request.current++;
    setInput("");
    setView({ kind: "idle" });
    resetPrompt();
    inputRef.current?.focus();
  }

  return (
    <div className="flex flex-col gap-7">
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-1.5">
        <div
          className="flex h-12 items-center gap-1 rounded-xl border border-input bg-background pr-1.5 pl-1 shadow-[0_0_0_3px] shadow-ring/30 transition-shadow focus-within:border-ring focus-within:shadow-ring/50 has-aria-invalid:border-destructive has-aria-invalid:shadow-destructive/25 dark:border-foreground/30 dark:bg-input/25"
        >
          <Input
            ref={inputRef}
            type="url"
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            placeholder="https://example.com/article"
            aria-label="웹 페이지 URL"
            aria-invalid={view.kind === "invalid" || undefined}
            aria-describedby={view.kind === "invalid" ? "url-error" : undefined}
            value={input}
            disabled={loading}
            onChange={(e) => {
              setInput(e.target.value);
              if (view.kind === "invalid") setView({ kind: "idle" });
            }}
            className="h-full flex-1 truncate border-0 bg-transparent px-2 shadow-none focus-visible:ring-0 aria-invalid:ring-0 dark:bg-transparent"
          />
          {input && (
            <Button type="button" variant="ghost" size="icon-sm" aria-label="지우기" title="지우기" onClick={clear} disabled={loading}>
              <XIcon />
            </Button>
          )}
          <span aria-hidden className="h-5.5 w-px bg-border" />
          <Button type="submit" size="icon-sm" aria-label={loading ? "변환 중" : "변환"} title="변환" disabled={loading}>
            {loading ? <Loader2Icon className="animate-spin" /> : <ArrowRightIcon />}
          </Button>
        </div>
        {view.kind === "invalid" && (
          <p id="url-error" className="text-[13px] text-destructive">
            올바른 웹 주소가 아닙니다. <code className="font-mono">https://</code>로 시작하는 주소를 붙여넣어 주세요.
          </p>
        )}
      </form>

      {view.kind === "failed" && (
        <Alert variant="destructive">
          <CircleAlertIcon />
          <AlertTitle>{FAILURES[view.reason].title}</AlertTitle>
          <AlertDescription>{FAILURES[view.reason].description}</AlertDescription>
        </Alert>
      )}

      {loading && <LoadingDocument />}

      {view.kind === "result" && (
        <ResultDocument
          page={view.page}
          prompt={prompt}
          choice={choice}
          onChoice={setChoice}
          customText={customText}
          onCustomText={setCustomText}
          promptOpen={promptOpen}
          onPromptOpen={setPromptOpen}
        />
      )}
    </div>
  );
}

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

function LoadingDocument() {
  return (
    <div aria-busy="true" aria-label="변환 중" className="flex flex-col">
      <div className="flex flex-col gap-2.5 border-y border-border py-5.5">
        <Skeleton className="h-6 w-3/5" />
        <Skeleton className="h-3.5 w-1/4" />
      </div>
      <div className="flex flex-col gap-2.5 py-5.5">
        <Skeleton className="h-3.5 w-[96%]" />
        <Skeleton className="h-3.5 w-[90%]" />
        <Skeleton className="h-3.5 w-[93%]" />
        <Skeleton className="h-3.5 w-[58%]" />
      </div>
    </div>
  );
}

type ResultProps = {
  page: ConvertedPage;
  prompt: string;
  choice: PromptChoice;
  onChoice: (choice: PromptChoice) => void;
  customText: string;
  onCustomText: (text: string) => void;
  promptOpen: boolean;
  onPromptOpen: (open: boolean) => void;
};

function ResultDocument({ page, prompt, choice, onChoice, customText, onCustomText, promptOpen, onPromptOpen }: ResultProps) {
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
              {page.host}
            </span>
          </p>
          <div className="ml-auto inline-flex" data-slot="button-group">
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

        <Collapsible open={promptOpen} onOpenChange={onPromptOpen} className="flex flex-col gap-2.5">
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
                if (next) onChoice(next);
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
                onChange={(e) => onCustomText(e.target.value)}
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
