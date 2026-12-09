import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";

import { getSaveStatus, saveArticle } from "../repository";
import { SaveArticleButton } from "./save-article-button";

const toastMock = vi.hoisted(() => Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("sonner", () => ({ toast: toastMock }));
vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({ marker: "browser-client" }) }));
vi.mock("../repository");

const PAGE = {
  title: "Git 브랜치 전략, 우리 팀이 trunk-based로 옮긴 이유",
  author: "박지윤",
  host: "engineering.lumen-labs.kr",
  markdown: "지난 2년 동안 우리 팀은 Git Flow를 썼습니다.",
};
const URL = "https://engineering.lumen-labs.kr/posts/git";

beforeEach(() => {
  vi.resetAllMocks();
});

describe("SaveArticleButton: 변환 결과를 저장한 글로 남긴다", () => {
  test("로그인한 사용자가 저장하면 이 URL과 변환 결과를 저장하고 저장됨으로 바뀐다", async () => {
    vi.mocked(getSaveStatus).mockResolvedValue("new");
    vi.mocked(saveArticle).mockResolvedValue();
    const user = userEvent.setup();
    render(<SaveArticleButton url={URL} page={PAGE} />);

    await user.click(await screen.findByRole("button", { name: "저장" }));

    expect(saveArticle).toHaveBeenCalledWith(expect.anything(), { url: URL, page: PAGE });
    expect(await screen.findByRole("button", { name: "저장됨" })).toBeInTheDocument();
    expect(toastMock.success).toHaveBeenCalled();
  });

  test("이미 저장한 URL이면 다시 저장으로 보이고, 누르면 갱신한 뒤 저장됨이 된다", async () => {
    vi.mocked(getSaveStatus).mockResolvedValue("saved");
    vi.mocked(saveArticle).mockResolvedValue();
    const user = userEvent.setup();
    render(<SaveArticleButton url={URL} page={PAGE} />);

    await user.click(await screen.findByRole("button", { name: "다시 저장" }));

    expect(saveArticle).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole("button", { name: "저장됨" })).toBeInTheDocument();
  });

  test("로그아웃 상태에서는 저장하지 않고 로그인하라고 알린다", async () => {
    vi.mocked(getSaveStatus).mockResolvedValue("signed-out");
    const user = userEvent.setup();
    render(<SaveArticleButton url={URL} page={PAGE} />);

    await user.click(await screen.findByRole("button", { name: "저장" }));

    expect(saveArticle).not.toHaveBeenCalled();
    expect(toastMock).toHaveBeenCalledWith(expect.stringContaining("로그인"), expect.anything());
  });

  test("저장에 실패하면 이유를 알리고 다시 저장할 수 있게 둔다", async () => {
    vi.mocked(getSaveStatus).mockResolvedValue("new");
    vi.mocked(saveArticle).mockRejectedValue(new Error("boom"));
    const user = userEvent.setup();
    render(<SaveArticleButton url={URL} page={PAGE} />);

    await user.click(await screen.findByRole("button", { name: "저장" }));

    expect(toastMock.error).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "저장" })).toBeEnabled();
  });

  test("저장하는 동안에는 버튼이 잠겨 같은 글을 두 번 보내지 않는다", async () => {
    vi.mocked(getSaveStatus).mockResolvedValue("new");
    let finish: () => void = () => {};
    vi.mocked(saveArticle).mockReturnValue(new Promise<void>((resolve) => (finish = resolve)));
    const user = userEvent.setup();
    render(<SaveArticleButton url={URL} page={PAGE} />);

    await user.click(await screen.findByRole("button", { name: "저장" }));

    expect(screen.getByRole("button", { name: /저장하는 중/ })).toBeDisabled();
    finish();
    expect(await screen.findByRole("button", { name: "저장됨" })).toBeInTheDocument();
    expect(saveArticle).toHaveBeenCalledTimes(1);
  });
});
