import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { notifyPartner } from '@/lib/notifyPartner'
import { supabase } from '@/lib/supabase'
import type { CheckInEntry } from '@/types/database'

export function useCheckIns() {
  return useQuery({
    queryKey: ['check-ins'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('check_ins')
        .select('*')
        .order('cycle_number', { ascending: false })
        .order('created_at', { ascending: false })
      if (error) throw error
      return (data ?? []) as CheckInEntry[]
    },
  })
}

export function useCreateCheckIn() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      authorId,
      cycleNumber,
      strengths,
      weaknesses,
      selfCritique,
      nextMonthPlan,
      rating,
    }: {
      authorId: string
      cycleNumber: number
      strengths: string
      weaknesses: string
      selfCritique: string
      nextMonthPlan: string
      rating: number
    }) => {
      const { error } = await supabase.from('check_ins').insert({
        author_id: authorId,
        cycle_number: cycleNumber,
        strengths: strengths.trim(),
        weaknesses: weaknesses.trim(),
        self_critique: selfCritique.trim(),
        next_month_plan: nextMonthPlan.trim(),
        rating,
      })
      if (error) throw error
      return cycleNumber
    },
    onSuccess: (cycleNumber) => {
      queryClient.invalidateQueries({ queryKey: ['check-ins'] })
      notifyPartner({
        eventType: 'checkin',
        title: `مراجعة الشهر رقم ${cycleNumber}`,
      })
    },
  })
}
