import { describe, expect, test } from "vitest";

import { composeWithPrompt, markdownFilename, planLlmOpen, resolvePrompt } from "./handoff";

describe("resolvePrompt: 선택한 프롬프트를 본문 앞에 붙일 문장으로 바꾼다", () => {
  test("없음은 빈 문자열이다", () => {
    expect(resolvePrompt("none", "무시됨")).toBe("");
  });

  test("프리셋은 완결된 문장이다", () => {
    expect(resolvePrompt("summary", "")).toBe("이 글을 요약해줘.");
    expect(resolvePrompt("ko", "")).toBe("이 글을 한국어로 번역해줘.");
    expect(resolvePrompt("easy", "")).toBe("이 글을 쉽게 설명해줘.");
  });

  test("직접 입력은 입력한 문장을 앞뒤 공백 없이 쓴다", () => {
    expect(resolvePrompt("custom", "  핵심 주장 세 가지만 뽑아줘 ")).toBe("핵심 주장 세 가지만 뽑아줘");
  });

  test("직접 입력이 비어 있으면 프롬프트 없음과 같다", () => {
    expect(resolvePrompt("custom", "   ")).toBe("");
  });
});

describe("composeWithPrompt: 복사·LLM 전달 내용을 만든다", () => {
  test("프롬프트가 있으면 프롬프트, 빈 줄, 본문 순서다", () => {
    expect(composeWithPrompt("# 제목\n\n본문", "이 글을 요약해줘.")).toBe("이 글을 요약해줘.\n\n# 제목\n\n본문");
  });

  test("프롬프트가 없으면 본문만 남는다", () => {
    expect(composeWithPrompt("# 제목\n\n본문", "")).toBe("# 제목\n\n본문");
  });
});

describe("planLlmOpen: 길이에 따라 미리 채우기와 클립보드 전달을 고른다", () => {
  test("짧은 글은 ChatGPT 입력창을 미리 채운다", () => {
    expect(planLlmOpen("chatgpt", "이 글을 요약해줘.\n\n짧은 본문")).toEqual({
      mode: "prefill",
      url: "https://chatgpt.com/?q=%EC%9D%B4%20%EA%B8%80%EC%9D%84%20%EC%9A%94%EC%95%BD%ED%95%B4%EC%A4%98.%0A%0A%EC%A7%A7%EC%9D%80%20%EB%B3%B8%EB%AC%B8",
    });
  });

  test("짧은 글은 Claude 새 대화를 미리 채운다", () => {
    expect(planLlmOpen("claude", "hello world")).toEqual({
      mode: "prefill",
      url: "https://claude.ai/new?q=hello%20world",
    });
  });

  test("인코딩한 주소가 8,000자를 넘으면 빈 새 대화를 열고 클립보드로 넘긴다", () => {
    expect(planLlmOpen("chatgpt", "a".repeat(8000))).toEqual({ mode: "clipboard", url: "https://chatgpt.com/" });
    expect(planLlmOpen("claude", "a".repeat(8000))).toEqual({ mode: "clipboard", url: "https://claude.ai/new" });
  });

  test("정확히 8,000자인 주소는 미리 채운다", () => {
    const base = "https://claude.ai/new?q=";
    const plan = planLlmOpen("claude", "a".repeat(8000 - base.length));
    expect(plan.mode).toBe("prefill");
    expect(plan.url).toHaveLength(8000);
  });

  test("한글처럼 인코딩하면 길어지는 글은 인코딩한 길이로 판단한다", () => {
    // 한글 한 글자는 %XX%XX%XX 9자가 된다. 1,000자 → 9,000자.
    expect(planLlmOpen("chatgpt", "가".repeat(1000)).mode).toBe("clipboard");
  });
});

describe("markdownFilename: 다운로드 파일 이름을 페이지 제목에서 만든다", () => {
  test("제목을 그대로 쓰고 .md를 붙인다", () => {
    expect(markdownFilename("Git 브랜치 전략, 우리 팀이 옮긴 이유", "a.com")).toBe("Git 브랜치 전략, 우리 팀이 옮긴 이유.md");
  });

  test("파일 이름에 쓸 수 없는 문자를 뺀다", () => {
    expect(markdownFilename('A/B: "C" <D>|E?*\\F', "a.com")).toBe("AB C DEF.md");
  });

  test("제목이 비어 있으면 호스트명을 쓴다", () => {
    expect(markdownFilename("   ", "devnotes.hyunwoo.io")).toBe("devnotes.hyunwoo.io.md");
  });

  test("너무 긴 제목은 80자로 자른다", () => {
    expect(markdownFilename("가".repeat(120), "a.com")).toBe("가".repeat(80) + ".md");
  });
});
