import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { getSavedArticle } from "@/features/saved/repository";
import { createClient } from "@/lib/supabase/server";

import { SavedArticleView } from "./saved-article";

export default async function SavedArticlePage({ params }: PageProps<"/saved/[id]">) {
  const { id } = await params;
  const supabase = await createClient();

  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect(`/auth/login?next=/saved/${encodeURIComponent(id)}`);

  const article = await getSavedArticle(supabase, id);
  if (!article) notFound();

  return (
    <div className="flex flex-col gap-5">
      <Link href="/saved" className="inline-flex items-center gap-1 self-start text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeftIcon className="size-3.5" />
        저장한 글
      </Link>
      <SavedArticleView article={article} />
    </div>
  );
}
