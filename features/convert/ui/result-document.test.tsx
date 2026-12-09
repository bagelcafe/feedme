import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test } from "vitest";

import { ResultDocument } from "./result-document";

const PAGE = {
  title: "Git 브랜치 전략, 우리 팀이 trunk-based로 옮긴 이유",
  author: "박지윤",
  host: "engineering.lumen-labs.kr",
  markdown: "지난 2년 동안 우리 팀은 Git Flow를 썼습니다.",
};

describe("ResultDocument: 변환 결과와 저장한 글이 함께 쓰는 문서 화면", () => {
  test("넘겨받은 액션을 복사하기 옆에 보여 준다", () => {
    render(<ResultDocument page={PAGE} actions={<button>저장</button>} />);

    expect(screen.getByRole("heading", { level: 2, name: PAGE.title })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "저장" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "복사하기" })).toBeInTheDocument();
  });

  test("원본 주소를 받으면 호스트명이 원본 페이지로 가는 링크가 된다", () => {
    render(<ResultDocument page={PAGE} sourceUrl="https://engineering.lumen-labs.kr/posts/git" />);

    expect(screen.getByRole("link", { name: PAGE.host })).toHaveAttribute("href", "https://engineering.lumen-labs.kr/posts/git");
  });

  test("원본 주소가 없으면 호스트명은 링크가 아니다", () => {
    render(<ResultDocument page={PAGE} />);

    expect(screen.queryByRole("link", { name: PAGE.host })).not.toBeInTheDocument();
    expect(screen.getByText(PAGE.host)).toBeInTheDocument();
  });

  test("프롬프트를 고르고 복사하면 프롬프트, 빈 줄, 본문 순서로 복사한다", async () => {
    const user = userEvent.setup();
    render(<ResultDocument page={PAGE} />);

    await user.click(screen.getByRole("button", { name: /프롬프트 추가하기/ }));
    await user.click(screen.getByRole("button", { name: "요약해줘" }));
    await user.click(screen.getByRole("button", { name: "복사하기" }));

    expect(await navigator.clipboard.readText()).toBe(`이 글을 요약해줘.\n\n${PAGE.markdown}`);
  });
});
