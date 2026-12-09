"use client";

import { Trash2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

import { deleteSavedArticle } from "../repository";

type DeleteArticleButtonProps = {
  id: string;
  title: string;
  /** Where to go after deleting. Without it the current page is just refreshed. */
  redirectTo?: string;
};

export function DeleteArticleButton({ id, title, redirectTo }: DeleteArticleButtonProps) {
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const router = useRouter();

  async function remove() {
    setDeleting(true);
    try {
      await deleteSavedArticle(createClient(), id);
    } catch {
      toast.error("삭제하지 못했습니다", { description: "잠시 후 다시 시도해 주세요." });
      setDeleting(false);
      return;
    }
    setDeleting(false);
    setOpen(false);
    toast.success("삭제했습니다");
    if (redirectTo) router.push(redirectTo);
    router.refresh();
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger render={<Button variant="ghost" size="sm" className="text-muted-foreground" />}>
        <Trash2Icon />
        삭제
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>저장한 글을 삭제할까요?</AlertDialogTitle>
          <AlertDialogDescription>
            &ldquo;{title}&rdquo;을(를) 삭제하면 되돌릴 수 없습니다. 원본 페이지는 그대로이고, 다시 변환해서 저장할 수 있습니다.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleting}>취소</AlertDialogCancel>
          <AlertDialogAction variant="destructive" disabled={deleting} onClick={remove}>
            삭제하기
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
