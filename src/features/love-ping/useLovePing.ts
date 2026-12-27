import { useMutation } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'

interface LovePingResponse {
  ok: boolean
  messageText: string
  deliveredViaTelegram: boolean
  telegramError?: string | null
}

export interface SendLovePingInput {
  message?: string
  file?: File | null
}

export function useSendLovePing() {
  return useMutation({
    mutationFn: async (input?: SendLovePingInput) => {
      const trimmedMessage = input?.message?.trim()

      if (input?.file) {
        const formData = new FormData()
        formData.append('file', input.file, input.file.name)
        if (trimmedMessage) {
          formData.append('message', trimmedMessage)
        }

        const { data, error } = await supabase.functions.invoke<LovePingResponse>('love-ping', {
          body: formData,
        })
        if (error) throw error
        return data
      }

      const { data, error } = await supabase.functions.invoke<LovePingResponse>('love-ping', {
        body: trimmedMessage ? { message: trimmedMessage } : {},
      })
      if (error) throw error
      return data
    },
  })
}
