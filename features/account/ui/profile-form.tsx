'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { createClient } from '@/lib/supabase/client'

type ProfileFormProps = {
  userId: string
  email: string
  displayName: string
}

export function ProfileForm({ userId, email, displayName }: ProfileFormProps) {
  const [name, setName] = useState(displayName)
  const [isSaving, setIsSaving] = useState(false)
  const router = useRouter()

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)

    const supabase = createClient()
    const { error } = await supabase
      .from('profiles')
      .update({ display_name: name.trim() || null })
      .eq('id', userId)

    setIsSaving(false)
    if (error) {
      toast.error('저장하지 못했습니다. 잠시 후 다시 시도해 주세요.')
      return
    }
    toast.success('저장했습니다.')
    router.refresh()
  }

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-6">
      <div className="grid gap-2">
        <Label htmlFor="email">이메일</Label>
        <Input id="email" type="email" value={email} readOnly />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="display-name">표시 이름</Label>
        <Input
          id="display-name"
          maxLength={50}
          placeholder="이름을 입력하세요"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>
      <Button type="submit" className="w-full sm:w-fit" disabled={isSaving}>
        {isSaving ? '저장하는 중...' : '저장'}
      </Button>
    </form>
  )
}
