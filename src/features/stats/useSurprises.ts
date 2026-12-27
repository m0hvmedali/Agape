import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { notifyPartner } from '@/lib/notifyPartner'
import { supabase } from '@/lib/supabase'
import type { HiddenSurprise } from '@/types/database'

export function useHiddenSurprises() {
  return useQuery({
    queryKey: ['hidden-surprises'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('hidden_surprises')
        .select('*')
        .order('slot_number', { ascending: true })
      if (error) throw error
      return (data ?? []) as HiddenSurprise[]
    },
  })
}

export function useUnlockHiddenSurprise() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (surpriseId: string) => {
      const { error } = await supabase
        .from('hidden_surprises')
        .update({
          is_unlocked: true,
          unlocked_at: new Date().toISOString(),
        })
        .eq('id', surpriseId)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['hidden-surprises'] })
    },
  })
}

export function useCreateHiddenSurprise() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      slotNumber,
      authorId,
      dayId,
      triggerLocation,
      secretMessage,
    }: {
      slotNumber: number
      authorId: string
      dayId?: string | null
      triggerLocation: string
      secretMessage: string
    }) => {
      const { error } = await supabase.from('hidden_surprises').insert({
        slot_number: slotNumber,
        author_id: authorId,
        day_id: dayId || null,
        trigger_location: triggerLocation.trim() || 'Our Book Wax Seal',
        secret_message: secretMessage.trim(),
      })
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['hidden-surprises'] })
      notifyPartner({ eventType: 'surprise' })
    },
  })
}
