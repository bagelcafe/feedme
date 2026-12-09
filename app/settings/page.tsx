import { redirect } from 'next/navigation'

import { ProfileForm } from '@/features/account/ui/profile-form'
import { createClient } from '@/lib/supabase/server'

export default async function SettingsPage() {
  const supabase = await createClient()

  const { data } = await supabase.auth.getClaims()
  const claims = data?.claims
  if (!claims) {
    redirect('/auth/login?next=/settings')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('email, display_name')
    .eq('id', claims.sub)
    .single()

  return (
    <div className="flex flex-col gap-7">
      <h1 className="text-2xl font-bold tracking-tight">설정</h1>
      <ProfileForm
        userId={claims.sub}
        email={profile?.email ?? claims.email ?? ''}
        displayName={profile?.display_name ?? ''}
      />
    </div>
  )
}
