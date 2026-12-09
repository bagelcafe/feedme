import { GlobeIcon, UserIcon } from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import type { SavedSummary } from "../repository";
import { DeleteArticleButton } from "./delete-article-button";

const savedDate = (iso: string) =>
  new Date(iso).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul", year: "numeric", month: "numeric", day: "numeric" });

export function SavedList({ items }: { items: SavedSummary[] }) {
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-start gap-3 border-y border-border py-8">
        <p className="text-muted-foreground">저장한 글이 없습니다. URL을 변환한 뒤 저장 버튼을 눌러 보세요.</p>
        <Link href="/" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
          URL 변환하러 가기
        </Link>
      </div>
    );
  }

  return (
    <ul className="flex flex-col border-t border-border">
      {items.map((item) => (
        <li key={item.id} className="flex items-start justify-between gap-3 border-b border-border py-4">
          <div className="flex min-w-0 flex-col gap-1.5">
            <Link href={`/saved/${item.id}`} className="text-lg leading-snug font-semibold text-pretty hover:underline">
              {item.title}
            </Link>
            <p className="flex flex-wrap gap-x-3 gap-y-1 text-[13px] text-muted-foreground">
              {item.author && (
                <span className="inline-flex items-center gap-1">
                  <UserIcon className="size-3.5" />
                  {item.author}
                </span>
              )}
              <span className="inline-flex items-center gap-1">
                <GlobeIcon className="size-3.5" />
                {item.host}
              </span>
              <span>{savedDate(item.updatedAt)}</span>
            </p>
          </div>
          <DeleteArticleButton id={item.id} title={item.title} />
        </li>
      ))}
    </ul>
  );
}
