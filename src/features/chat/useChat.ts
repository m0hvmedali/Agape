import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { notifyPartner } from '@/lib/notifyPartner'
import { supabase } from '@/lib/supabase'
import type { Message, MessageType, Reaction } from '@/types/database'

export function useChat(currentUserId: string | undefined) {
  const queryClient = useQueryClient()
  const [isPartnerOnline, setIsPartnerOnline] = useState(false)

  const messagesQuery = useQuery({
    queryKey: ['chat-messages'],
    enabled: Boolean(currentUserId),
    queryFn: async () => {
      const [msgsRes, reactRes] = await Promise.all([
        supabase.from('messages').select('*').order('created_at', { ascending: true }),
        supabase.from('reactions').select('*').eq('target_type', 'message'),
      ])
      if (msgsRes.error) throw msgsRes.error
      if (reactRes.error) throw reactRes.error
      return {
        messages: (msgsRes.data ?? []) as Message[],
        reactions: (reactRes.data ?? []) as Reaction[],
      }
    },
  })

  useEffect(() => {
    if (!currentUserId) return

    const channel = supabase.channel('agape:online', {
      config: { presence: { key: currentUserId } },
    })

    channel
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'messages' },
        () => {
          queryClient.invalidateQueries({ queryKey: ['chat-messages'] })
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'reactions', filter: 'target_type=eq.message' },
        () => {
          queryClient.invalidateQueries({ queryKey: ['chat-messages'] })
        },
      )
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState()
        const keys = Object.keys(state)
        setIsPartnerOnline(keys.some((k) => k !== currentUserId))
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({
            user_id: currentUserId,
            online_at: new Date().toISOString(),
          })
        }
      })

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [currentUserId, queryClient])

  // Mark incoming unread messages as read
  useEffect(() => {
    if (!currentUserId || !messagesQuery.data?.messages) return
    const unreadIds = messagesQuery.data.messages
      .filter((m) => m.sender_id !== currentUserId && !m.read_at)
      .map((m) => m.id)

    if (unreadIds.length > 0) {
      void supabase
        .from('messages')
        .update({ read_at: new Date().toISOString() })
        .in('id', unreadIds)
    }
  }, [currentUserId, messagesQuery.data?.messages])

  return {
    messages: messagesQuery.data?.messages ?? [],
    reactions: messagesQuery.data?.reactions ?? [],
    isLoading: messagesQuery.isLoading,
    isPartnerOnline,
  }
}

export function useSendMessage() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      senderId,
      messageType = 'text',
      body = null,
      mediaUrl = null,
      voiceDurationSec = null,
      sharedDayId = null,
      locationPayload = null,
    }: {
      senderId: string
      messageType?: MessageType
      body?: string | null
      mediaUrl?: string | null
      voiceDurationSec?: number | null
      sharedDayId?: string | null
      locationPayload?: Record<string, unknown> | null
    }) => {
      const { error } = await supabase.from('messages').insert({
        sender_id: senderId,
        message_type: messageType,
        body,
        media_url: mediaUrl,
        voice_duration_sec: voiceDurationSec,
        shared_day_id: sharedDayId,
        location_payload: locationPayload,
      })
      if (error) throw error
    },
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ['chat-messages'] })
      const preview =
        vars.messageType === 'voice'
          ? '🎤 رسالة صوتية'
          : vars.messageType === 'photo'
            ? '📷 صورة جديدة'
            : vars.messageType === 'memory_share'
              ? '📖 شارك معاك ذكرى'
              : vars.body?.slice(0, 80) || ''
      notifyPartner({ eventType: 'message', preview })
    },
  })
}

export function useToggleMessageReaction() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      messageId,
      userId,
      emoji,
      currentEmoji,
    }: {
      messageId: string
      userId: string
      emoji: string
      currentEmoji?: string
      targetLabel?: string
    }) => {
      if (currentEmoji === emoji) {
        const { error } = await supabase
          .from('reactions')
          .delete()
          .eq('target_type', 'message')
          .eq('target_id', messageId)
          .eq('user_id', userId)
        if (error) throw error
      } else {
        const { error } = await supabase.from('reactions').upsert(
          {
            target_type: 'message',
            target_id: messageId,
            user_id: userId,
            emoji,
          },
          { onConflict: 'target_type,target_id,user_id' },
        )
        if (error) throw error
      }
    },
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ['chat-messages'] })
      if (vars.currentEmoji !== vars.emoji) {
        notifyPartner({
          eventType: 'reaction',
          title: vars.targetLabel ? `على رسالة: "${vars.targetLabel}"` : 'على رسالة في الشات',
          preview: vars.emoji,
        })
      }
    },
  })
}
