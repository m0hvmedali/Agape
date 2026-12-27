import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { notifyPartner } from '@/lib/notifyPartner'
import { supabase } from '@/lib/supabase'
import type { Letter, LockedLetterMetadata } from '@/types/database'

export function useLetters() {
  return useQuery({
    queryKey: ['letters'],
    queryFn: async () => {
      const [lettersRes, lockedRes] = await Promise.all([
        supabase.from('letters').select('*').order('created_at', { ascending: false }),
        supabase.rpc('get_locked_letters_metadata'),
      ])

      if (lettersRes.error) throw lettersRes.error
      if (lockedRes.error) throw lockedRes.error

      return {
        letters: (lettersRes.data ?? []) as Letter[],
        lockedPartnerLetters: (lockedRes.data ?? []) as LockedLetterMetadata[],
      }
    },
  })
}

export function useCreateLetter() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      authorId,
      title,
      body,
      sealStyle = 'terracotta',
      unlockAt,
    }: {
      authorId: string
      title: string
      body: string
      sealStyle?: string
      unlockAt: string | null
    }) => {
      const { error } = await supabase.from('letters').insert({
        author_id: authorId,
        title: title.trim(),
        body: body.trim(),
        seal_style: sealStyle,
        unlock_at: unlockAt,
      })
      if (error) throw error
    },
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ['letters'] })
      notifyPartner({ eventType: 'letter', title: vars.title.trim() })
    },
  })
}

export function useMarkLetterRead() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (letterId: string) => {
      const { error } = await supabase
        .from('letters')
        .update({ read_at: new Date().toISOString() })
        .eq('id', letterId)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['letters'] })
    },
  })
}
