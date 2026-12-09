import { describe, expect, test } from "vitest";

import { normalizeUrl } from "./url";

describe("normalizeUrl: 붙여넣은 값을 변환할 수 있는 웹 주소로 바꾼다", () => {
  test("https 주소는 그대로 받는다", () => {
    expect(normalizeUrl("https://blog.example.com/post?id=3")).toBe("https://blog.example.com/post?id=3");
  });

  test("http 주소도 받는다", () => {
    expect(normalizeUrl("http://example.org/a")).toBe("http://example.org/a");
  });

  test("스킴이 없으면 https://를 붙인다", () => {
    expect(normalizeUrl("example.com/post")).toBe("https://example.com/post");
  });

  test("앞뒤 공백은 무시한다", () => {
    expect(normalizeUrl("  https://example.com/  ")).toBe("https://example.com/");
  });

  test.each([
    ["빈 값", ""],
    ["공백이 섞인 문장", "lumen labs 블로그 글"],
    ["http(s)가 아닌 스킴", "ftp://example.com/file"],
    ["javascript 스킴", "javascript:alert(1)"],
    ["점이 없는 호스트", "localhost"],
  ])("거절한다: %s", (_label, raw) => {
    expect(normalizeUrl(raw)).toBeNull();
  });
});
