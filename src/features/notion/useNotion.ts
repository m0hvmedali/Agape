import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { notifyPartner } from '@/lib/notifyPartner'
import { supabase } from '@/lib/supabase'
import type { NotionFolder, NotionPage } from '@/types/database'

export function useNotionWorkspace() {
  return useQuery({
    queryKey: ['notion-workspace'],
    queryFn: async () => {
      const [foldersRes, pagesRes] = await Promise.all([
        supabase.from('notion_folders').select('*').order('sort_order', { ascending: true }),
        supabase.from('notion_pages').select('*').order('updated_at', { ascending: false }),
      ])
      if (foldersRes.error) throw foldersRes.error
      if (pagesRes.error) throw pagesRes.error
      return {
        folders: (foldersRes.data ?? []) as NotionFolder[],
        pages: (pagesRes.data ?? []) as NotionPage[],
      }
    },
  })
}

export function useCreateNotionFolder() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (name: string) => {
      const { error } = await supabase.from('notion_folders').insert({ name: name.trim() })
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notion-workspace'] })
    },
  })
}

export function useCreateNotionPage() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      authorId,
      title = 'Untitled Page',
      folderId = null,
    }: {
      authorId: string
      title?: string
      folderId?: string | null
    }) => {
      const { data, error } = await supabase
        .from('notion_pages')
        .insert({
          author_id: authorId,
          last_edited_by: authorId,
          title: title.trim() || 'Untitled Page',
          folder_id: folderId,
          blocks: {
            type: 'doc',
            content: [{ type: 'paragraph', content: [{ type: 'text', text: '' }] }],
          },
        })
        .select()
        .single()
      if (error) throw error
      return data as NotionPage
    },
    onSuccess: (createdPage) => {
      queryClient.invalidateQueries({ queryKey: ['notion-workspace'] })
      notifyPartner({ eventType: 'note', title: createdPage.title })
    },
  })
}

export function useNotionPage(pageId: string | undefined, currentUserId: string | undefined) {
  const queryClient = useQueryClient()
  const [presentUserIds, setPresentUserIds] = useState<string[]>([])

  const pageQuery = useQuery({
    queryKey: ['notion-page', pageId],
    enabled: Boolean(pageId),
    queryFn: async () => {
      if (!pageId) throw new Error('Missing pageId')
      const { data, error } = await supabase
        .from('notion_pages')
        .select('*')
        .eq('id', pageId)
        .single()
      if (error) throw error
      return data as NotionPage
    },
  })

  useEffect(() => {
    if (!pageId || !currentUserId) return

    const channel = supabase.channel(`notion:${pageId}`, {
      config: { presence: { key: currentUserId } },
    })

    channel
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'notion_pages', filter: `id=eq.${pageId}` },
        (payload) => {
          const updated = payload.new as NotionPage
          if (updated.last_edited_by !== currentUserId) {
            queryClient.setQueryData(['notion-page', pageId], updated)
          }
        },
      )
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState()
        setPresentUserIds(Object.keys(state))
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
  }, [pageId, currentUserId, queryClient])

  return {
    page: pageQuery.data,
    isLoading: pageQuery.isLoading,
    presentUserIds,
  }
}

export function useUpdateNotionPage() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      pageId,
      patch,
    }: {
      pageId: string
      patch: Partial<Pick<NotionPage, 'title' | 'blocks' | 'is_pinned' | 'status_label' | 'last_edited_by'>>
    }) => {
      const { error } = await supabase.from('notion_pages').update(patch).eq('id', pageId)
      if (error) throw error
    },
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ['notion-workspace'] })
      queryClient.invalidateQueries({ queryKey: ['notion-page', vars.pageId] })
    },
  })
}
