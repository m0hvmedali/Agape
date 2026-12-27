import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { notifyPartner } from '@/lib/notifyPartner'
import { supabase } from '@/lib/supabase'
import type { EventCategory, SharedEvent } from '@/types/database'

export function useEvents() {
  return useQuery({
    queryKey: ['events'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('events')
        .select('*')
        .order('starts_at', { ascending: true })
      if (error) throw error
      return (data ?? []) as SharedEvent[]
    },
  })
}

export function useCreateEvent() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      authorId,
      title,
      category,
      startsAt,
      locationName,
      reminderEnabled,
    }: {
      authorId: string
      title: string
      category: EventCategory
      startsAt: string
      locationName?: string
      reminderEnabled: boolean
    }) => {
      const { error } = await supabase.from('events').insert({
        author_id: authorId,
        title: title.trim(),
        category,
        starts_at: startsAt,
        location_name: locationName?.trim() || null,
        reminder_enabled: reminderEnabled,
      })
      if (error) throw error
    },
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ['events'] })
      queryClient.invalidateQueries({ queryKey: ['feed-meta'] })
      notifyPartner({ eventType: 'event', title: vars.title.trim() })
    },
  })
}

export function useToggleEventReminder() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ eventId, enabled }: { eventId: string; enabled: boolean }) => {
      const { error } = await supabase
        .from('events')
        .update({ reminder_enabled: !enabled })
        .eq('id', eventId)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] })
    },
  })
}
