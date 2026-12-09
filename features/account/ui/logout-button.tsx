'use client'

import { useRouter } from 'next/navigation'

import { Button } from '@/components/ui/button'
import { createClient } from '@/lib/supabase/client'

export function LogoutButton() {
  const router = useRouter()

  const logout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    // 헤더와 보호된 화면이 로그아웃 상태를 바로 반영하도록 홈으로 보내고 새로고침합니다.
    router.push('/')
    router.refresh()
  }

  return (
    <Button variant="ghost" size="sm" onClick={logout}>
      로그아웃
    </Button>
  )
}
