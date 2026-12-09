'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { safeNextPath } from '@/features/account/safe-next-path'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'

export function LoginForm({ className, ...props }: React.ComponentPropsWithoutRef<'div'>) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    const supabase = createClient()
    setIsLoading(true)
    setError(null)

    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      setError(
        error.code === 'invalid_credentials'
          ? '이메일 또는 비밀번호가 올바르지 않습니다.'
          : '로그인하지 못했습니다. 잠시 후 다시 시도해 주세요.',
      )
      setIsLoading(false)
      return
    }

    // 서버에서 그려지는 헤더가 새 로그인 상태를 바로 반영하도록 함께 새로고침합니다.
    const next = new URLSearchParams(window.location.search).get('next')
    router.push(safeNextPath(next, '/'))
    router.refresh()
  }

  return (
    <div className={cn('flex flex-col gap-6', className)} {...props}>
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-medium tracking-normal">로그인</CardTitle>
          <CardDescription>이메일과 비밀번호로 로그인합니다.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin}>
            <div className="flex flex-col gap-6">
              <div className="grid gap-2">
                <Label htmlFor="email">이메일</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="name@example.com"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="password">비밀번호</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? '로그인하는 중...' : '로그인'}
              </Button>
            </div>
            <div className="mt-4 text-center text-sm">
              계정이 없나요?{' '}
              <Link href="/auth/sign-up" className="underline underline-offset-4">
                가입하기
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
