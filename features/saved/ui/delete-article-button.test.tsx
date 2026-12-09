import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";

import { deleteSavedArticle } from "../repository";
import { DeleteArticleButton } from "./delete-article-button";

const router = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }));
const toastMock = vi.hoisted(() => Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("sonner", () => ({ toast: toastMock }));
vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({ marker: "browser-client" }) }));
vi.mock("../repository");

beforeEach(() => {
  vi.resetAllMocks();
});

describe("DeleteArticleButton: 확인한 뒤에만 저장한 글을 지운다", () => {
  test("삭제를 누르면 확인을 묻고, 확인 전에는 지우지 않는다", async () => {
    const user = userEvent.setup();
    render(<DeleteArticleButton id="a1" title="삭제할 글" />);

    await user.click(screen.getByRole("button", { name: "삭제" }));

    expect(await screen.findByRole("alertdialog")).toHaveTextContent("삭제할 글");
    expect(deleteSavedArticle).not.toHaveBeenCalled();
  });

  test("취소하면 지우지 않고 확인창이 닫힌다", async () => {
    const user = userEvent.setup();
    render(<DeleteArticleButton id="a1" title="삭제할 글" />);
    await user.click(screen.getByRole("button", { name: "삭제" }));

    await user.click(await screen.findByRole("button", { name: "취소" }));

    expect(deleteSavedArticle).not.toHaveBeenCalled();
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  test("확인하면 그 글을 지우고 화면을 새로 그린다", async () => {
    vi.mocked(deleteSavedArticle).mockResolvedValue();
    const user = userEvent.setup();
    render(<DeleteArticleButton id="a1" title="삭제할 글" />);
    await user.click(screen.getByRole("button", { name: "삭제" }));

    await user.click(await screen.findByRole("button", { name: "삭제하기" }));

    expect(deleteSavedArticle).toHaveBeenCalledWith(expect.anything(), "a1");
    expect(router.refresh).toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();
  });

  test("이동할 주소가 있으면 지운 뒤 그곳으로 간다", async () => {
    vi.mocked(deleteSavedArticle).mockResolvedValue();
    const user = userEvent.setup();
    render(<DeleteArticleButton id="a1" title="삭제할 글" redirectTo="/saved" />);
    await user.click(screen.getByRole("button", { name: "삭제" }));

    await user.click(await screen.findByRole("button", { name: "삭제하기" }));

    expect(router.push).toHaveBeenCalledWith("/saved");
  });

  test("삭제에 실패하면 이유를 알리고 이동하지 않는다", async () => {
    vi.mocked(deleteSavedArticle).mockRejectedValue(new Error("boom"));
    const user = userEvent.setup();
    render(<DeleteArticleButton id="a1" title="삭제할 글" redirectTo="/saved" />);
    await user.click(screen.getByRole("button", { name: "삭제" }));

    await user.click(await screen.findByRole("button", { name: "삭제하기" }));

    expect(toastMock.error).toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();
  });
});
