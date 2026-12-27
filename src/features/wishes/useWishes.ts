import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { notifyPartner } from '@/lib/notifyPartner'
import { supabase } from '@/lib/supabase'
import type { Wish } from '@/types/database'

export function useWishes() {
  return useQuery({
    queryKey: ['wishes'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('wishes')
        .select('*')
        .order('is_fulfilled', { ascending: true })
        .order('created_at', { ascending: false })
      if (error) throw error
      return (data ?? []) as Wish[]
    },
  })
}

export function useCreateWish() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      authorId,
      title,
      locationName,
      category = 'outing',
    }: {
      authorId: string
      title: string
      locationName?: string
      category?: string
    }) => {
      const { error } = await supabase.from('wishes').insert({
        author_id: authorId,
        title: title.trim(),
        location_name: locationName?.trim() || null,
        category,
      })
      if (error) throw error
    },
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ['wishes'] })
      notifyPartner({ eventType: 'wish', title: vars.title.trim() })
    },
  })
}

export function useToggleWishFulfilled() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ wishId, isFulfilled }: { wishId: string; isFulfilled: boolean }) => {
      const nextFulfilled = !isFulfilled
      const { error } = await supabase
        .from('wishes')
        .update({
          is_fulfilled: nextFulfilled,
          fulfilled_at: nextFulfilled ? new Date().toISOString() : null,
        })
        .eq('id', wishId)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wishes'] })
    },
  })
}
