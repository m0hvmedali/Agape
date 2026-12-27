import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { uploadMediaToCloudinary } from '@/lib/cloudinary'
import { notifyPartner } from '@/lib/notifyPartner'
import { supabase } from '@/lib/supabase'
import type { MediaItem, MediaPlacement } from '@/types/database'

const ARCHIVE_PLACEMENTS: MediaPlacement[] = [
  'archive_ticket',
  'archive_receipt',
  'archive_screenshot',
  'archive_candid',
]

export function useArchiveItems() {
  return useQuery({
    queryKey: ['archive-items'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('media')
        .select('*')
        .in('placement', ARCHIVE_PLACEMENTS)
        .order('created_at', { ascending: false })
      if (error) throw error
      return (data ?? []) as MediaItem[]
    },
  })
}

export function useCreateArchiveItem() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      authorId,
      placement,
      caption,
      file,
      metadata,
    }: {
      authorId: string
      placement: MediaPlacement
      caption: string
      file?: File | null
      metadata: Record<string, unknown>
    }) => {
      let url = ''
      let publicId: string | null = null
      let thumbnailUrl: string | null = null

      if (file) {
        const uploaded = await uploadMediaToCloudinary(file)
        url = uploaded.url
        publicId = uploaded.publicId
        thumbnailUrl = uploaded.thumbnailUrl
      }

      const { error } = await supabase.from('media').insert({
        author_id: authorId,
        media_type: 'photo',
        placement,
        cloudinary_public_id: publicId,
        url,
        thumbnail_url: thumbnailUrl,
        caption: caption.trim() || null,
        metadata,
      })
      if (error) throw error
    },
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ['archive-items'] })
      notifyPartner({ eventType: 'archive', title: vars.caption.trim() || undefined })
    },
  })
}
