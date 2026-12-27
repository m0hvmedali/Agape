import { useMutation } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'

interface LovePingResponse {
  ok: boolean
  messageText: string
  deliveredViaTelegram: boolean
}

export function useSendLovePing() {
  return useMutation({
    mutationFn: async (message?: string) => {
      const { data, error } = await supabase.functions.invoke<LovePingResponse>('love-ping', {
        body: message ? { message } : {},
      })
      if (error) throw error
      return data
    },
  })
}
