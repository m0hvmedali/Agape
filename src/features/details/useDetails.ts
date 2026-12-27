import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { uploadMediaToCloudinary } from '@/lib/cloudinary'
import { notifyPartner } from '@/lib/notifyPartner'
import { supabase } from '@/lib/supabase'
import type { LittleDetail, LittleDetailCategory, Reaction } from '@/types/database'

export function useLittleDetails() {
  return useQuery({
    queryKey: ['little-details'],
    queryFn: async () => {
      const [detailsRes, reactionsRes] = await Promise.all([
        supabase.from('little_details').select('*').order('detail_date', { ascending: false }),
        supabase.from('reactions').select('*').eq('target_type', 'detail'),
      ])
      if (detailsRes.error) throw detailsRes.error
      if (reactionsRes.error) throw reactionsRes.error
      return {
        details: (detailsRes.data ?? []) as LittleDetail[],
        reactions: (reactionsRes.data ?? []) as Reaction[],
      }
    },
  })
}

export function useCreateDetail() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      authorId,
      category,
      content,
      detailDate,
      file,
    }: {
      authorId: string
      category: LittleDetailCategory
      content: string
      detailDate: string
      file?: File | null
    }) => {
      let thumbnailUrl: string | null = null
      if (file) {
        const uploaded = await uploadMediaToCloudinary(file)
        thumbnailUrl = uploaded.thumbnailUrl
      }

      const { error } = await supabase.from('little_details').insert({
        author_id: authorId,
        category,
        content: content.trim(),
        detail_date: detailDate,
        thumbnail_url: thumbnailUrl,
      })
      if (error) throw error
    },
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ['little-details'] })
      notifyPartner({ eventType: 'detail', title: vars.content.trim().slice(0, 80) })
    },
  })
}

export function useToggleDetailPin() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, isPinned }: { id: string; isPinned: boolean }) => {
      const { error } = await supabase
        .from('little_details')
        .update({ is_pinned_to_book: !isPinned })
        .eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['little-details'] })
    },
  })
}
