import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

import { SavedArticleView } from "./saved-article";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({}) }));

const ARTICLE = {
  id: "0b0a2d1e-6f6e-4f0e-9d3b-1d2f4a5b6c7d",
  url: "https://engineering.lumen-labs.kr/posts/git",
  title: "Git 브랜치 전략, 우리 팀이 trunk-based로 옮긴 이유",
  author: "박지윤",
  host: "engineering.lumen-labs.kr",
  markdown: "지난 2년 동안 우리 팀은 Git Flow를 썼습니다.\n\n## 무엇이 문제였나",
  updatedAt: "2026-12-09T03:00:00Z",
};

afterEach(() => vi.unstubAllGlobals());

describe("SavedArticleView: 저장한 글을 변환 결과와 같은 문서로 다시 본다", () => {
  test("저장한 제목, 저자, 본문을 보여 주고 원본 페이지로 가는 링크와 삭제 버튼이 있다", () => {
    render(<SavedArticleView article={ARTICLE} />);

    expect(screen.getByRole("heading", { level: 2, name: ARTICLE.title })).toBeInTheDocument();
    expect(screen.getByText("박지윤")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "무엇이 문제였나" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: ARTICLE.host })).toHaveAttribute("href", ARTICLE.url);
    expect(screen.getByRole("button", { name: "삭제" })).toBeInTheDocument();
  });

  test("원본 페이지를 다시 가져오지 않고 저장한 Markdown을 프롬프트와 함께 복사한다", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    render(<SavedArticleView article={ARTICLE} />);

    await user.click(screen.getByRole("button", { name: /프롬프트 추가하기/ }));
    await user.click(screen.getByRole("button", { name: "쉽게 설명해줘" }));
    await user.click(screen.getByRole("button", { name: "복사하기" }));

    expect(await navigator.clipboard.readText()).toBe(`이 글을 쉽게 설명해줘.\n\n${ARTICLE.markdown}`);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
