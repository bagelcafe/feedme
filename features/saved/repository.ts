import type { SupabaseClient } from "@supabase/supabase-js";

export type SavedSummary = { id: string; title: string; host: string; author: string | null; updatedAt: string };
export type SavedArticle = SavedSummary & { url: string; markdown: string };
export type SaveStatus = "signed-out" | "new" | "saved";
export type ArticleToSave = {
  url: string;
  page: { title: string; author: string | null; host: string; markdown: string };
};

type SummaryRow = { id: string; title: string; host: string; author: string | null; updated_at: string };
type ArticleRow = SummaryRow & { url: string; markdown: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const toSummary = (row: SummaryRow): SavedSummary => ({
  id: row.id,
  title: row.title,
  host: row.host,
  author: row.author,
  updatedAt: row.updated_at,
});

/** Whether the visitor can save, and whether this url is already one of their saved articles. */
export async function getSaveStatus(client: SupabaseClient, url: string): Promise<SaveStatus> {
  const { data: auth } = await client.auth.getClaims();
  if (!auth?.claims) return "signed-out";

  const { data, error } = await client.from("saved_articles").select("id").eq("url", url).maybeSingle();
  if (error) throw error;
  return data ? "saved" : "new";
}

/** Save a snapshot; the same user saving the same url again updates the existing row. */
export async function saveArticle(client: SupabaseClient, { url, page }: ArticleToSave): Promise<void> {
  const { error } = await client.from("saved_articles").upsert(
    { url, title: page.title, author: page.author, host: page.host, markdown: page.markdown },
    { onConflict: "user_id,url" },
  );
  if (error) throw error;
}

export async function deleteSavedArticle(client: SupabaseClient, id: string): Promise<void> {
  const { error } = await client.from("saved_articles").delete().eq("id", id);
  if (error) throw error;
}

/** The caller's saved articles, most recently saved first. The body is left out of the list. */
export async function listSavedArticles(client: SupabaseClient): Promise<SavedSummary[]> {
  const { data, error } = await client
    .from("saved_articles")
    .select("id, title, host, author, updated_at")
    .order("updated_at", { ascending: false });
  if (error) throw error;
  return (data as SummaryRow[]).map(toSummary);
}

/** One saved article of the caller, or null when it does not exist or belongs to someone else. */
export async function getSavedArticle(client: SupabaseClient, id: string): Promise<SavedArticle | null> {
  if (!UUID.test(id)) return null;

  const { data, error } = await client
    .from("saved_articles")
    .select("id, title, host, author, updated_at, url, markdown")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const row = data as ArticleRow;
  return { ...toSummary(row), url: row.url, markdown: row.markdown };
}
