"use client";

import { BookmarkCheckIcon, BookmarkIcon, Loader2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

import { type ArticleToSave, getSaveStatus, saveArticle } from "../repository";

type State = "checking" | "signed-out" | "new" | "saved" | "saving" | "done";

/** Saves the converted article for the signed-in user; asks a visitor to sign in first. */
export function SaveArticleButton({ url, page }: ArticleToSave) {
  const [state, setState] = useState<State>("checking");
  const router = useRouter();

  useEffect(() => {
    let current = true;
    getSaveStatus(createClient(), url)
      .then((status) => current && setState(status))
      // The status is only a label hint; if it cannot be read, offer a plain save.
      .catch(() => current && setState("new"));
    return () => {
      current = false;
    };
  }, [url]);

  async function save() {
    if (state === "signed-out") {
      toast("저장하려면 로그인하세요", {
        description: "로그인한 뒤 다시 변환해서 저장할 수 있습니다.",
        action: {
          label: "로그인",
          onClick: () => router.push("/auth/login"),
        },
      });
      return;
    }

    const wasSaved = state === "saved";
    setState("saving");
    try {
      await saveArticle(createClient(), { url, page });
    } catch {
      toast.error("저장하지 못했습니다", { description: "잠시 후 다시 시도해 주세요." });
      setState(wasSaved ? "saved" : "new");
      return;
    }
    setState("done");
    toast.success(wasSaved ? "저장한 글을 갱신했습니다" : "저장했습니다", {
      description: "헤더의 저장한 글에서 다시 볼 수 있습니다.",
    });
  }

  if (state === "saving") {
    return (
      <Button variant="outline" size="sm" disabled>
        <Loader2Icon className="animate-spin" />
        저장하는 중
      </Button>
    );
  }
  if (state === "done") {
    return (
      <Button variant="outline" size="sm" disabled>
        <BookmarkCheckIcon />
        저장됨
      </Button>
    );
  }
  return (
    <Button variant="outline" size="sm" disabled={state === "checking"} onClick={save}>
      <BookmarkIcon />
      {state === "saved" ? "다시 저장" : "저장"}
    </Button>
  );
}
