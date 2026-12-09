"use client";

import { ArrowRightIcon, CircleAlertIcon, Loader2Icon, XIcon } from "lucide-react";
import { type FormEvent, type ReactNode, useRef, useState } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

import type { ConvertedPage, ConvertFailure } from "../extract";
import { normalizeUrl } from "../url";
import { ResultDocument } from "./result-document";

type ViewState =
  | { kind: "idle" }
  | { kind: "invalid" }
  | { kind: "loading" }
  | { kind: "failed"; reason: ConvertFailure }
  | { kind: "result"; page: ConvertedPage; url: string };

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

export type ConverterResult = { page: ConvertedPage; url: string };

type ConverterProps = {
  /** Extra actions for the result, such as saving it. The converter does not know what they do. */
  renderActions?: (result: ConverterResult) => ReactNode;
};

export function Converter({ renderActions }: ConverterProps) {
  const [input, setInput] = useState("");
  const [view, setView] = useState<ViewState>({ kind: "idle" });
  const inputRef = useRef<HTMLInputElement>(null);
  const request = useRef(0);

  const loading = view.kind === "loading";
  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const url = normalizeUrl(input);
    if (!url) {
      setView({ kind: "invalid" });
      return;
    }
    setInput(url);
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
      if (data.ok) next = { kind: "result", page: data.page, url };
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
          // A new conversion is a new document, so the prompt choice starts over.
          key={view.url}
          page={view.page}
          actions={renderActions?.({ page: view.page, url: view.url })}
        />
      )}
    </div>
  );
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
