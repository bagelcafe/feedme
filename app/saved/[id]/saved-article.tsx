"use client";

import { ResultDocument } from "@/features/convert/ui/result-document";
import type { SavedArticle } from "@/features/saved/repository";
import { DeleteArticleButton } from "@/features/saved/ui/delete-article-button";

/** A saved article shown like a fresh conversion, plus delete. Composes convert and saved. */
export function SavedArticleView({ article }: { article: SavedArticle }) {
  return (
    <ResultDocument
      page={{ title: article.title, author: article.author, host: article.host, markdown: article.markdown }}
      sourceUrl={article.url}
      actions={<DeleteArticleButton id={article.id} title={article.title} redirectTo="/saved" />}
    />
  );
}
