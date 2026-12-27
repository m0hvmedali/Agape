import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { notifyPartner } from '@/lib/notifyPartner'
import { supabase } from '@/lib/supabase'
import type { Comment, Reaction, Reflection, SharedEvent } from '@/types/database'

export function useFeedMetadata() {
  return useQuery({
    queryKey: ['feed-meta'],
    queryFn: async () => {
      const nowIso = new Date().toISOString()
      const [reactionsRes, commentsRes, reflectionsRes, eventRes] = await Promise.all([
        supabase.from('reactions').select('*').in('target_type', ['day', 'media']),
        supabase.from('comments').select('*').order('created_at', { ascending: true }),
        supabase.from('reflections').select('*'),
        supabase
          .from('events')
          .select('*')
          .gte('starts_at', nowIso)
          .order('starts_at', { ascending: true })
          .limit(1),
      ])

      return {
        reactions: (reactionsRes.data ?? []) as Reaction[],
        comments: (commentsRes.data ?? []) as Comment[],
        reflections: (reflectionsRes.data ?? []) as Reflection[],
        nextEvent: ((eventRes.data ?? [])[0] ?? null) as SharedEvent | null,
      }
    },
  })
}

export function useToggleReaction() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      targetType,
      targetId,
      userId,
      alreadyLiked,
    }: {
      targetType: 'day' | 'media' | 'message'
      targetId: string
      userId: string
      alreadyLiked: boolean
      targetLabel?: string
    }) => {
      if (alreadyLiked) {
        const { error } = await supabase
          .from('reactions')
          .delete()
          .eq('target_type', targetType)
          .eq('target_id', targetId)
          .eq('user_id', userId)
        if (error) throw error
      } else {
        const { error } = await supabase.from('reactions').upsert(
          {
            target_type: targetType,
            target_id: targetId,
            user_id: userId,
            emoji: '❤️',
          },
          { onConflict: 'target_type,target_id,user_id' },
        )
        if (error) throw error
      }
    },
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ['feed-meta'] })
      if (!vars.alreadyLiked) {
        notifyPartner({
          eventType: 'reaction',
          title: vars.targetLabel ? `على: ${vars.targetLabel}` : undefined,
          preview: '❤️',
        })
      }
    },
  })
}

export function useAddComment() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      dayId,
      authorId,
      body,
    }: {
      dayId: string
      authorId: string
      body: string
      dayTitle?: string
    }) => {
      const { error } = await supabase.from('comments').insert({
        day_id: dayId,
        author_id: authorId,
        body: body.trim(),
      })
      if (error) throw error
    },
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ['feed-meta'] })
      notifyPartner({
        eventType: 'comment',
        title: vars.dayTitle ? `على: ${vars.dayTitle}` : undefined,
        preview: vars.body.trim().slice(0, 80),
      })
    },
  })
}
