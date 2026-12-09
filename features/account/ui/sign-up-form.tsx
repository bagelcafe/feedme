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

function signUpErrorMessage(code: string | undefined) {
  switch (code) {
    case 'user_already_exists':
    case 'email_exists':
      return '이미 가입된 이메일입니다. 로그인해 주세요.'
    case 'weak_password':
      return '비밀번호가 너무 약합니다. 6자 이상으로 입력해 주세요.'
    default:
      return '가입하지 못했습니다. 잠시 후 다시 시도해 주세요.'
  }
}

export function SignUpForm({ className, ...props }: React.ComponentPropsWithoutRef<'div'>) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [repeatPassword, setRepeatPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (password !== repeatPassword) {
      setError('비밀번호가 서로 다릅니다.')
      return
    }

    const supabase = createClient()
    setIsLoading(true)

    const { data, error } = await supabase.auth.signUp({ email, password })
    if (error) {
      setError(signUpErrorMessage(error.code))
      setIsLoading(false)
      return
    }

    // 이메일 확인을 끈 프로젝트에서는 가입 응답에 세션이 들어 있어 바로 로그인된 상태입니다.
    const next = new URLSearchParams(window.location.search).get('next')
    const destination = safeNextPath(next, '/')
    if (data.session) {
      router.push(destination)
      router.refresh()
    } else {
      setError('가입은 됐지만 로그인되지 않았습니다. 로그인 화면에서 다시 시도해 주세요.')
      setIsLoading(false)
    }
  }

  return (
    <div className={cn('flex flex-col gap-6', className)} {...props}>
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-medium tracking-normal">가입하기</CardTitle>
          <CardDescription>이메일과 비밀번호로 계정을 만듭니다.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSignUp}>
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
                  autoComplete="new-password"
                  minLength={6}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="repeat-password">비밀번호 확인</Label>
                <Input
                  id="repeat-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  value={repeatPassword}
                  onChange={(e) => setRepeatPassword(e.target.value)}
                />
              </div>
              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? '가입하는 중...' : '가입하기'}
              </Button>
            </div>
            <div className="mt-4 text-center text-sm">
              이미 계정이 있나요?{' '}
              <Link href="/auth/login" className="underline underline-offset-4">
                로그인
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
