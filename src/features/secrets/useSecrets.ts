import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { notifyPartner } from '@/lib/notifyPartner'
import { supabase } from '@/lib/supabase'
import type { LockedSecretMetadata, SecretCapsule, SecretMediaType } from '@/types/database'

export function useSecrets() {
  return useQuery({
    queryKey: ['secrets'],
    queryFn: async () => {
      const [secretsRes, lockedRes] = await Promise.all([
        supabase.from('secrets').select('*').order('unlock_at', { ascending: true }),
        supabase.rpc('get_locked_secrets_metadata'),
      ])

      if (secretsRes.error) throw secretsRes.error
      if (lockedRes.error) throw lockedRes.error

      return {
        secrets: (secretsRes.data ?? []) as SecretCapsule[],
        lockedPartnerSecrets: (lockedRes.data ?? []) as LockedSecretMetadata[],
      }
    },
  })
}

export function useCreateSecret() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      authorId,
      title,
      teaserHint,
      body,
      mediaUrl,
      mediaType,
      unlockAt,
    }: {
      authorId: string
      title: string
      teaserHint?: string
      body?: string | null
      mediaUrl?: string | null
      mediaType: SecretMediaType
      unlockAt: string
    }) => {
      const { error } = await supabase.from('secrets').insert({
        author_id: authorId,
        title: title.trim(),
        teaser_hint: teaserHint?.trim() || null,
        body: body?.trim() || null,
        media_url: mediaUrl || null,
        media_type: mediaType,
        unlock_at: unlockAt,
      })
      if (error) throw error
    },
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ['secrets'] })
      queryClient.invalidateQueries({ queryKey: ['secrets-locked-count'] })
      notifyPartner({ eventType: 'secret', title: vars.title.trim() })
    },
  })
}
