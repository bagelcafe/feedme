// @vitest-environment node
import { describe, expect, test } from "vitest";

import { convertPage } from "./extract";

const ARTICLE = `<!doctype html><html lang="ko"><head>
<title>Git 브랜치 전략 | Lumen Labs</title>
<meta name="author" content="박지윤">
<meta property="og:site_name" content="Lumen Labs">
</head><body>
<nav><a href="/">홈</a><a href="/about">소개</a></nav>
<article>
<h1>Git 브랜치 전략</h1>
<p>지난 2년 동안 우리 팀은 Git Flow를 썼습니다. 팀이 커지면서 머지 충돌이 배포 속도를 늦추기 시작했고, 그래서 짧은 브랜치로 옮겼습니다.</p>
<h2>무엇이 문제였나</h2>
<ul><li>브랜치 평균 수명이 9.4일</li><li>릴리스마다 체리픽 17건</li></ul>
<p>자세한 내용은 <a href="/posts/flags">플래그 정리 가이드</a>에 있습니다. 이 문단은 추출기가 본문으로 판단할 만큼 충분히 깁니다.</p>
</article>
<footer>© 2026 Lumen Labs</footer>
</body></html>`;

function respond(body: string, init: { status?: number; contentType?: string } = {}): typeof fetch {
  return async () =>
    new Response(body, {
      status: init.status ?? 200,
      headers: { "content-type": init.contentType ?? "text/html; charset=utf-8" },
    });
}

describe("convertPage: 페이지 본문을 Markdown으로 추출한다", () => {
  test("제목, 저자, 호스트명과 Markdown 본문을 돌려준다", async () => {
    const result = await convertPage("https://engineering.lumen-labs.kr/posts/git", { fetch: respond(ARTICLE) });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.page.title).toBe("Git 브랜치 전략");
    expect(result.page.author).toBe("박지윤");
    expect(result.page.host).toBe("engineering.lumen-labs.kr");
    expect(result.page.markdown).toContain("## 무엇이 문제였나");
    expect(result.page.markdown).toContain("- 브랜치 평균 수명이 9.4일");
    expect(result.page.markdown).toContain("[플래그 정리 가이드](https://engineering.lumen-labs.kr/posts/flags)");
    expect(result.page.markdown).not.toContain("© 2026");
  });

  test("저자를 찾지 못하면 저자는 null이다", async () => {
    const html = ARTICLE.replace('<meta name="author" content="박지윤">', "");
    const result = await convertPage("https://a.example.com/p", { fetch: respond(html) });
    expect(result.ok && result.page.author).toBeNull();
  });

  test("제목이 없으면 호스트명을 제목으로 쓴다", async () => {
    const html = ARTICLE.replace(/<title>.*<\/title>/, "").replace("<h1>Git 브랜치 전략</h1>", "").replace('<meta property="og:site_name" content="Lumen Labs">', "");
    const result = await convertPage("https://a.example.com/p", { fetch: respond(html) });
    expect(result.ok && result.page.title).toBe("a.example.com");
  });
});

describe("convertPage: 변환할 수 없는 페이지는 이유를 돌려준다", () => {
  test("4xx/5xx 응답은 접근 불가다", async () => {
    expect(await convertPage("https://a.example.com/p", { fetch: respond("no", { status: 403 }) })).toEqual({ ok: false, reason: "unreachable" });
    expect(await convertPage("https://a.example.com/p", { fetch: respond("no", { status: 500 }) })).toEqual({ ok: false, reason: "unreachable" });
  });

  test("접속에 실패하면 접근 불가다", async () => {
    const failing: typeof fetch = async () => { throw new TypeError("fetch failed"); };
    expect(await convertPage("https://a.example.com/p", { fetch: failing })).toEqual({ ok: false, reason: "unreachable" });
  });

  test("HTML이 아닌 응답은 웹 페이지가 아니다", async () => {
    expect(await convertPage("https://a.example.com/f.pdf", { fetch: respond("%PDF-1.7", { contentType: "application/pdf" }) })).toEqual({ ok: false, reason: "not-html" });
  });

  test("본문이 비어 있으면 빈 본문이다", async () => {
    const html = `<!doctype html><html><head><title>앱</title></head><body><div id="root"></div><script>render()</script></body></html>`;
    expect(await convertPage("https://spa.example.com/", { fetch: respond(html) })).toEqual({ ok: false, reason: "empty" });
  });

  test("정해진 시간 안에 응답이 없으면 시간 초과다", async () => {
    const hanging: typeof fetch = (_input, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => reject(init.signal!.reason));
      });
    expect(await convertPage("https://slow.example.com/", { fetch: hanging, timeoutMs: 20 })).toEqual({ ok: false, reason: "timeout" });
  });
});
