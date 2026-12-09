import { redirect } from "next/navigation";

import { listSavedArticles } from "@/features/saved/repository";
import { SavedList } from "@/features/saved/ui/saved-list";
import { createClient } from "@/lib/supabase/server";

export default async function SavedPage() {
  const supabase = await createClient();

  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/auth/login?next=/saved");

  const items = await listSavedArticles(supabase);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold tracking-tight">저장한 글</h1>
      <SavedList items={items} />
    </div>
  );
}
