"use client";

import { Converter } from "@/features/convert/ui/converter";
import { SaveArticleButton } from "@/features/saved/ui/save-article-button";

/** The converter with a save action on its result. Composes convert and saved. */
export function HomeConverter() {
  return <Converter renderActions={({ page, url }) => <SaveArticleButton url={url} page={page} />} />;
}
