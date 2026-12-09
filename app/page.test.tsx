import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import Home from "@/app/page";

test("홈 화면은 FEED-ME 제목과 URL 입력창을 보여준다", () => {
  render(<Home />);

  expect(screen.getByRole("heading", { level: 1, name: "FEED-ME" })).toBeInTheDocument();
  expect(screen.getByText("어떤 URL이든, Markdown으로.")).toBeInTheDocument();
  expect(screen.getByRole("textbox", { name: "웹 페이지 URL" })).toBeInTheDocument();
});
