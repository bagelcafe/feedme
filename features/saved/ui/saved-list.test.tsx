import { render, screen, within } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";

import { SavedList } from "./saved-list";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({}) }));

const ITEMS = [
  { id: "b2", title: "두 번째 글", host: "b.example.com", author: "김하늘", updatedAt: "2026-12-09T03:00:00Z" },
  { id: "a1", title: "첫 번째 글", host: "a.example.com", author: null, updatedAt: "2026-12-08T03:00:00Z" },
];

describe("SavedList: 저장한 글 목록", () => {
  test("각 글의 제목, 호스트명, 저자, 저장 날짜를 보여 주고 상세로 가는 링크가 된다", () => {
    render(<SavedList items={ITEMS} />);

    const first = screen.getAllByRole("listitem")[0];
    expect(within(first).getByRole("link", { name: /두 번째 글/ })).toHaveAttribute("href", "/saved/b2");
    expect(within(first).getByText("b.example.com")).toBeInTheDocument();
    expect(within(first).getByText("김하늘")).toBeInTheDocument();
    expect(within(first).getByText("2026. 12. 9.")).toBeInTheDocument();
  });

  test("받은 순서대로 보여 주고, 저자가 없으면 저자 표시가 빠진다", () => {
    render(<SavedList items={ITEMS} />);

    const rows = screen.getAllByRole("listitem");
    expect(rows).toHaveLength(2);
    expect(within(rows[1]).getByRole("link", { name: /첫 번째 글/ })).toBeInTheDocument();
    expect(within(rows[1]).queryByText("김하늘")).not.toBeInTheDocument();
  });

  test("글마다 삭제 버튼이 있다", () => {
    render(<SavedList items={ITEMS} />);

    expect(screen.getAllByRole("button", { name: "삭제" })).toHaveLength(2);
  });

  test("저장한 글이 없으면 안내와 변환 화면으로 가는 링크를 보여 준다", () => {
    render(<SavedList items={[]} />);

    expect(screen.getByText(/저장한 글이 없습니다/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /변환/ })).toHaveAttribute("href", "/");
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });
});
