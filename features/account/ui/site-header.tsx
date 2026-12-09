import Link from 'next/link'

import { Button } from '@/components/ui/button'
import { ThemeToggle } from '@/components/theme-toggle'
import { LogoutButton } from '@/features/account/ui/logout-button'
import { createClient } from '@/lib/supabase/server'

export async function SiteHeader() {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  const signedIn = Boolean(data?.claims)

  return (
    <header className="mx-auto flex w-full max-w-170 items-center justify-end gap-1 px-5 pt-4">
      {signedIn ? (
        <>
          <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/saved" />}>
            저장한 글
          </Button>
          <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/settings" />}>
            설정
          </Button>
          <LogoutButton />
        </>
      ) : (
        <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/auth/login" />}>
          로그인
        </Button>
      )}
      <ThemeToggle />
    </header>
  )
}
