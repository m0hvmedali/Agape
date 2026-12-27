import { useMutation } from '@tanstack/react-query'
import { uploadAttachmentToCloudinary } from '@/lib/cloudinary'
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
      let fileUrl: string | undefined
      let fileType: 'photo' | 'video' | 'audio' | 'document' | undefined
      let fileName: string | undefined

      if (input?.file) {
        const uploaded = await uploadAttachmentToCloudinary(input.file)
        fileUrl = uploaded.url
        fileType = uploaded.fileType
        fileName = uploaded.fileName
      }

      const trimmedMessage = input?.message?.trim()
      const { data, error } = await supabase.functions.invoke<LovePingResponse>('love-ping', {
        body: {
          ...(trimmedMessage ? { message: trimmedMessage } : {}),
          ...(fileUrl ? { fileUrl, fileType, fileName } : {}),
        },
      })
      if (error) throw error
      return data
    },
  })
}
