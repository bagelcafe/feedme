import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

import { Converter } from "./converter";

const PAGE = {
  title: "Git 브랜치 전략, 우리 팀이 trunk-based로 옮긴 이유",
  author: "박지윤",
  host: "engineering.lumen-labs.kr",
  markdown: "지난 2년 동안 우리 팀은 Git Flow를 썼습니다.\n\n## 무엇이 문제였나\n\n- 브랜치 평균 수명이 9.4일",
};

function mockConvertApi(body: unknown, status = 200) {
  const fetchMock = vi.fn(async () => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

// userEvent.setup() installs its own navigator.clipboard stub; read what the app wrote from it.
const clipboardText = () => navigator.clipboard.readText();
afterEach(() => vi.unstubAllGlobals());

async function convert(user: ReturnType<typeof userEvent.setup>, value: string) {
  await user.type(screen.getByRole("textbox", { name: "웹 페이지 URL" }), value);
  await user.click(screen.getByRole("button", { name: "변환" }));
}

describe("Converter: URL을 붙여넣어 본문을 Markdown으로 본다", () => {
  test("스킴 없는 주소도 https로 변환을 요청하고 제목·저자·본문을 보여 준다", async () => {
    const fetchMock = mockConvertApi({ ok: true, page: PAGE });
    const user = userEvent.setup();
    render(<Converter />);

    await convert(user, "engineering.lumen-labs.kr/posts/git");

    expect(await screen.findByRole("heading", { level: 2, name: PAGE.title })).toBeInTheDocument();
    expect(screen.getByText("박지윤")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "무엇이 문제였나" })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/convert",
      expect.objectContaining({ method: "POST", body: JSON.stringify({ url: "https://engineering.lumen-labs.kr/posts/git" }) }),
    );
  });

  test("저자가 없으면 저자 표시가 빠진다", async () => {
    mockConvertApi({ ok: true, page: { ...PAGE, author: null } });
    const user = userEvent.setup();
    render(<Converter />);
    await convert(user, "https://a.example.com/p");

    await screen.findByRole("heading", { level: 2, name: PAGE.title });
    expect(screen.queryByText("박지윤")).not.toBeInTheDocument();
    expect(screen.getByText(PAGE.host)).toBeInTheDocument();
  });

  test("웹 주소가 아니면 요청하지 않고 입력창 아래에 오류를 보여 준다", async () => {
    const fetchMock = mockConvertApi({});
    const user = userEvent.setup();
    render(<Converter />);
    await convert(user, "lumen labs 블로그 글");

    expect(screen.getByText(/올바른 웹 주소가 아닙니다/)).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "웹 페이지 URL" })).toHaveAttribute("aria-invalid", "true");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test.each([
    ["unreachable", "페이지에 접근할 수 없습니다"],
    ["not-html", "웹 페이지가 아닙니다"],
    ["empty", "본문을 찾지 못했습니다"],
    ["timeout", "응답이 너무 늦습니다"],
  ])("변환 실패(%s)는 이유를 보여 주고 입력은 그대로 둔다", async (reason, title) => {
    mockConvertApi({ ok: false, reason }, 422);
    const user = userEvent.setup();
    render(<Converter />);
    await convert(user, "https://a.example.com/p");

    expect(await screen.findByRole("alert")).toHaveTextContent(title);
    expect(screen.getByRole("textbox", { name: "웹 페이지 URL" })).toHaveValue("https://a.example.com/p");
  });

  test("지우기는 입력, 결과, 프롬프트 선택을 모두 처음으로 돌린다", async () => {
    mockConvertApi({ ok: true, page: PAGE });
    const user = userEvent.setup();
    render(<Converter />);
    await convert(user, "https://a.example.com/p");
    await screen.findByRole("heading", { level: 2, name: PAGE.title });

    await user.click(screen.getByRole("button", { name: "지우기" }));

    expect(screen.getByRole("textbox", { name: "웹 페이지 URL" })).toHaveValue("");
    expect(screen.queryByRole("heading", { level: 2 })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "지우기" })).not.toBeInTheDocument();
  });
});

describe("Converter: 프롬프트를 골라 복사한다", () => {
  async function renderResult() {
    mockConvertApi({ ok: true, page: PAGE });
    const user = userEvent.setup();
    render(<Converter />);
    await convert(user, "https://a.example.com/p");
    await screen.findByRole("heading", { level: 2, name: PAGE.title });
    return user;
  }

  test("프롬프트가 없으면 Markdown 원문만 복사한다", async () => {
    const user = await renderResult();
    await user.click(screen.getByRole("button", { name: "복사하기" }));
    await waitFor(async () => expect(await clipboardText()).toBe(PAGE.markdown));
  });

  test("프리셋을 고르면 프롬프트, 빈 줄, 본문 순서로 복사한다", async () => {
    const user = await renderResult();
    await user.click(screen.getByRole("button", { name: /프롬프트 추가하기/ }));
    await user.click(screen.getByRole("button", { name: "요약해줘" }));
    await user.click(screen.getByRole("button", { name: "복사하기" }));
    await waitFor(async () => expect(await clipboardText()).toBe(`이 글을 요약해줘.\n\n${PAGE.markdown}`));
  });

  test("직접 입력을 고를 때만 입력창이 나타나고, 적은 문장이 붙는다", async () => {
    const user = await renderResult();
    await user.click(screen.getByRole("button", { name: /프롬프트 추가하기/ }));
    expect(screen.queryByRole("textbox", { name: "직접 입력한 프롬프트" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "직접 입력" }));
    await user.type(screen.getByRole("textbox", { name: "직접 입력한 프롬프트" }), "핵심 주장 세 가지만 뽑아줘");
    await user.click(screen.getByRole("button", { name: "복사하기" }));
    await waitFor(async () => expect(await clipboardText()).toBe(`핵심 주장 세 가지만 뽑아줘\n\n${PAGE.markdown}`));
  });

  test("새 URL을 변환하면 프롬프트가 없음으로 돌아간다", async () => {
    const user = await renderResult();
    await user.click(screen.getByRole("button", { name: /프롬프트 추가하기/ }));
    await user.click(screen.getByRole("button", { name: "요약해줘" }));

    await user.click(screen.getByRole("button", { name: "지우기" }));
    await convert(user, "https://b.example.com/q");
    await screen.findByRole("heading", { level: 2, name: PAGE.title });
    await user.click(screen.getByRole("button", { name: "복사하기" }));
    await waitFor(async () => expect(await clipboardText()).toBe(PAGE.markdown));
  });
});

describe("Converter: ChatGPT·Claude로 연다", () => {
  test("긴 글은 클립보드에 프롬프트와 본문을 넣고 빈 새 대화를 연다", async () => {
    const long = { ...PAGE, markdown: "가".repeat(3000) };
    mockConvertApi({ ok: true, page: long });
    const open = vi.fn();
    vi.stubGlobal("open", open);
    const user = userEvent.setup();
    render(<Converter />);
    await convert(user, "https://a.example.com/p");
    await screen.findByRole("heading", { level: 2, name: PAGE.title });

    await user.click(screen.getByRole("button", { name: /프롬프트 추가하기/ }));
    await user.click(screen.getByRole("button", { name: "쉽게 설명해줘" }));
    await user.click(screen.getByRole("button", { name: "다른 내보내기" }));
    await act(async () => {
      await user.click(await screen.findByRole("menuitem", { name: /Claude로 열기/ }));
    });

    await waitFor(async () => expect(await clipboardText()).toBe(`이 글을 쉽게 설명해줘.\n\n${long.markdown}`));
    expect(open).toHaveBeenCalledWith("https://claude.ai/new", "_blank", "noopener");
  });

  test("클립보드 쓰기가 막혀도 새 대화는 열고, 붙여넣지 못했다고 알린다", async () => {
    mockConvertApi({ ok: true, page: { ...PAGE, markdown: "가".repeat(3000) } });
    const open = vi.fn();
    vi.stubGlobal("open", open);
    const user = userEvent.setup();
    render(<Converter />);
    await convert(user, "https://a.example.com/p");
    await screen.findByRole("heading", { level: 2, name: PAGE.title });
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new DOMException("denied", "NotAllowedError"));

    await user.click(screen.getByRole("button", { name: "다른 내보내기" }));
    await user.click(await screen.findByRole("menuitem", { name: /Claude로 열기/ }));

    await waitFor(() => expect(open).toHaveBeenCalledWith("https://claude.ai/new", "_blank", "noopener"));
  });

  test("짧은 글은 프롬프트와 본문을 채운 주소로 연다", async () => {
    mockConvertApi({ ok: true, page: PAGE });
    const open = vi.fn();
    vi.stubGlobal("open", open);
    const user = userEvent.setup();
    render(<Converter />);
    await convert(user, "https://a.example.com/p");
    await screen.findByRole("heading", { level: 2, name: PAGE.title });

    await user.click(screen.getByRole("button", { name: "다른 내보내기" }));
    const menu = await screen.findByRole("menu");
    await user.click(within(menu).getByRole("menuitem", { name: /ChatGPT로 열기/ }));

    expect(open).toHaveBeenCalledWith(`https://chatgpt.com/?q=${encodeURIComponent(PAGE.markdown)}`, "_blank", "noopener");
  });
});
