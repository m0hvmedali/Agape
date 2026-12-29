import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { notifyPartner } from '@/lib/notifyPartner'
import { supabase } from '@/lib/supabase'
import type { ProblemEntry } from '@/types/database'

export function useProblems() {
  return useQuery({
    queryKey: ['problems'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('problems')
        .select('*')
        .order('status', { ascending: true })
        .order('created_at', { ascending: false })
      if (error) throw error
      return (data ?? []) as ProblemEntry[]
    },
  })
}

export function useCreateProblem() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      authorId,
      title,
      body,
      needTag,
    }: {
      authorId: string
      title: string
      body: string
      needTag?: string
    }) => {
      const { error } = await supabase.from('problems').insert({
        author_id: authorId,
        title: title.trim(),
        body: body.trim(),
        need_tag: needTag || null,
      })
      if (error) throw error
    },
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ['problems'] })
      notifyPartner({ eventType: 'problem', title: vars.title.trim() })
    },
  })
}

export function useResolveProblem() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      id,
      resolvedBy,
      resolutionNote,
      title,
    }: {
      id: string
      resolvedBy: string
      resolutionNote: string
      title: string
    }) => {
      const { error } = await supabase
        .from('problems')
        .update({
          status: 'resolved',
          resolved_by: resolvedBy,
          resolution_note: resolutionNote.trim() || null,
          resolved_at: new Date().toISOString(),
        })
        .eq('id', id)
      if (error) throw error
      return title
    },
    onSuccess: (title) => {
      queryClient.invalidateQueries({ queryKey: ['problems'] })
      notifyPartner({ eventType: 'problem_resolved', title })
    },
  })
}
