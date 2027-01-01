import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { uploadMediaToCloudinary } from '@/lib/cloudinary'
import { notifyPartner } from '@/lib/notifyPartner'
import { supabase } from '@/lib/supabase'
import type {
  DayMemory,
  HiddenSurprise,
  LocationCategory,
  MediaItem,
  MoodCategory,
  Profile,
  Reflection,
} from '@/types/database'

export interface DayWithMedia extends DayMemory {
  media: MediaItem[]
}

export interface ReflectionStatusRow {
  author_id: string
  has_written: boolean
  created_at: string
}

export function useProfiles() {
  return useQuery({
    queryKey: ['profiles'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: true })
      if (error) throw error
      return (data ?? []) as Profile[]
    },
  })
}

export function useDays() {
  return useQuery({
    queryKey: ['days'],
    queryFn: async (): Promise<DayWithMedia[]> => {
      const { data: daysData, error: daysError } = await supabase
        .from('days')
        .select('*')
        .order('memory_date', { ascending: false })
        .order('created_at', { ascending: false })

      if (daysError) throw daysError
      const days = (daysData ?? []) as DayMemory[]
      if (days.length === 0) return []

      const { data: mediaData, error: mediaError } = await supabase
        .from('media')
        .select('*')
        .in(
          'day_id',
          days.map((d) => d.id),
        )
        .order('is_photo_of_the_day', { ascending: false })
        .order('sort_order', { ascending: true })

      if (mediaError) throw mediaError
      const mediaList = (mediaData ?? []) as MediaItem[]

      const grouped = new Map<string, MediaItem[]>()
      for (const item of mediaList) {
        if (!item.day_id) continue
        const existing = grouped.get(item.day_id) ?? []
        existing.push(item)
        grouped.set(item.day_id, existing)
      }

      return days.map((day) => ({
        ...day,
        media: grouped.get(day.id) ?? [],
      }))
    },
  })
}

export function useDayDetail(dayId: string | undefined) {
  return useQuery({
    queryKey: ['day', dayId],
    enabled: Boolean(dayId),
    queryFn: async () => {
      if (!dayId) throw new Error('Missing dayId')

      const [dayRes, mediaRes, reflectionsRes, statusRes, surprisesRes] = await Promise.all([
        supabase.from('days').select('*').eq('id', dayId).single(),
        supabase
          .from('media')
          .select('*')
          .eq('day_id', dayId)
          .order('is_photo_of_the_day', { ascending: false })
          .order('sort_order', { ascending: true }),
        supabase.from('reflections').select('*').eq('day_id', dayId),
        supabase.rpc('get_reflection_status', { p_day_id: dayId }),
        supabase.from('hidden_surprises').select('*').eq('day_id', dayId),
      ])

      if (dayRes.error) throw dayRes.error

      return {
        day: dayRes.data as DayMemory,
        media: (mediaRes.data ?? []) as MediaItem[],
        reflections: (reflectionsRes.data ?? []) as Reflection[],
        reflectionStatuses: (statusRes.data ?? []) as ReflectionStatusRow[],
        surprises: (surprisesRes.data ?? []) as HiddenSurprise[],
      }
    },
  })
}

export interface CreateMemoryInput {
  authorId: string
  title: string
  caption: string
  memoryDate: string
  vibe: string
  moodCategory: MoodCategory
  locationName?: string
  locationCategory?: LocationCategory
  latitude?: number | null
  longitude?: number | null
  dualReflectionsEnabled: boolean
  songTitle?: string
  songArtist?: string
  songFile?: File | null
  quoteText?: string
  bestMoment?: string
  funnyMoment?: string
  wishId?: string
  placement?: 'post' | 'reel'
  files: File[]
  onProgress?: (done: number, total: number) => void
}

async function uploadFilesInBatches(
  files: File[],
  onProgress?: (done: number, total: number) => void,
) {
  const BATCH_SIZE = 4
  const total = files.length
  let completed = 0
  const succeeded: Awaited<ReturnType<typeof uploadMediaToCloudinary>>[] = []
  let failedCount = 0

  onProgress?.(0, total)
  for (let i = 0; i < files.length; i += BATCH_SIZE) {
    const chunk = files.slice(i, i + BATCH_SIZE)
    const settled = await Promise.allSettled(
      chunk.map(async (file) => {
        const res = await uploadMediaToCloudinary(file)
        completed += 1
        onProgress?.(completed, total)
        return res
      }),
    )
    for (const r of settled) {
      if (r.status === 'fulfilled') {
        succeeded.push(r.value)
      } else {
        failedCount += 1
        completed += 1
        onProgress?.(completed, total)
      }
    }
  }
  return { succeeded, failedCount }
}

export function useCreateMemory() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: CreateMemoryInput) => {
      let songPreviewUrl: string | null = null
      if (input.songFile) {
        const uploadedSong = await uploadMediaToCloudinary(input.songFile)
        songPreviewUrl = uploadedSong.url
      }

      const resolvedSongTitle =
        input.songTitle?.trim() ||
        (input.songFile ? input.songFile.name.replace(/\.[^/.]+$/, '') : null)

      const { data: dayRow, error: dayError } = await supabase
        .from('days')
        .insert({
          author_id: input.authorId,
          title: input.title.trim() || 'Quiet Memory',
          caption: input.caption.trim(),
          memory_date: input.memoryDate,
          vibe: input.vibe,
          mood_category: input.moodCategory,
          location_name: input.locationName?.trim() || null,
          location_category: input.locationCategory ?? null,
          latitude: input.latitude ?? null,
          longitude: input.longitude ?? null,
          dual_reflections_enabled: input.dualReflectionsEnabled,
          song_title: resolvedSongTitle,
          song_artist: input.songArtist?.trim() || null,
          song_preview_url: songPreviewUrl,
          quote_text: input.quoteText?.trim() || null,
          best_moment: input.bestMoment?.trim() || null,
          funny_moment: input.funnyMoment?.trim() || null,
        })
        .select()
        .single()

      if (dayError) throw dayError
      const createdDay = dayRow as DayMemory

      if (resolvedSongTitle || songPreviewUrl) {
        const { error: songError } = await supabase.from('soundtrack_songs').insert({
          author_id: input.authorId,
          day_id: createdDay.id,
          title: resolvedSongTitle || 'Memory Track',
          artist: input.songArtist?.trim() || 'Unknown Artist',
          preview_url: songPreviewUrl,
          mood_tag: input.vibe || null,
        })
        if (songError) throw songError
      }

      if (input.files.length > 0) {
        const { succeeded: uploadedResults } = await uploadFilesInBatches(
          input.files,
          input.onProgress,
        )

        if (uploadedResults.length > 0) {
          const mediaInserts = uploadedResults.map((item, idx) => ({
            day_id: createdDay.id,
            author_id: input.authorId,
            media_type: item.mediaType,
            placement:
              item.mediaType === 'video' ? ('reel' as const) : (input.placement ?? ('post' as const)),
            cloudinary_public_id: item.publicId,
            url: item.url,
            thumbnail_url: item.thumbnailUrl,
            caption: idx === 0 ? input.caption.trim() || null : null,
            is_photo_of_the_day: idx === 0,
            duration_sec: item.durationSec,
            sort_order: idx,
          }))

          const { error: mediaError } = await supabase.from('media').insert(mediaInserts)
          if (mediaError) throw mediaError
        }
      }

      if (input.wishId) {
        const { error: wishError } = await supabase
          .from('wishes')
          .update({
            converted_day_id: createdDay.id,
            is_fulfilled: true,
            fulfilled_at: new Date().toISOString(),
          })
          .eq('id', input.wishId)
        if (wishError) throw wishError
      }

      return createdDay
    },
    onSuccess: (createdDay, vars) => {
      queryClient.invalidateQueries({ queryKey: ['days'] })
      queryClient.invalidateQueries({ queryKey: ['wishes'] })
      queryClient.invalidateQueries({ queryKey: ['soundtrack-songs'] })
      notifyPartner({
        eventType: vars.placement === 'reel' ? 'reel' : 'post',
        title: createdDay.title,
      })
    },
  })
}

export function useToggleBookmark() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ dayId, isBookmarked }: { dayId: string; isBookmarked: boolean }) => {
      const { error } = await supabase
        .from('days')
        .update({ is_bookmarked: !isBookmarked })
        .eq('id', dayId)
      if (error) throw error
    },
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ['days'] })
      queryClient.invalidateQueries({ queryKey: ['day', vars.dayId] })
    },
  })
}

export function useUpdateDayRating() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      dayId,
      field,
      value,
    }: {
      dayId: string
      field: 'rating_partner_1' | 'rating_partner_2'
      value: number
    }) => {
      const { error } = await supabase
        .from('days')
        .update({ [field]: value })
        .eq('id', dayId)
      if (error) throw error
    },
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ['days'] })
      queryClient.invalidateQueries({ queryKey: ['day', vars.dayId] })
    },
  })
}

export function useSubmitReflection() {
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
    }) => {
      const { error } = await supabase.from('reflections').upsert(
        {
          day_id: dayId,
          author_id: authorId,
          body: body.trim(),
        },
        { onConflict: 'day_id,author_id' },
      )
      if (error) throw error
    },
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ['day', vars.dayId] })
      notifyPartner({ eventType: 'reflection' })
    },
  })
}

export function useAddMediaToDay() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      dayId,
      authorId,
      files,
      existingCount,
      onProgress,
    }: {
      dayId: string
      authorId: string
      files: File[]
      existingCount: number
      onProgress?: (done: number, total: number) => void
    }) => {
      const { succeeded, failedCount } = await uploadFilesInBatches(files, onProgress)
      if (succeeded.length === 0) {
        throw new Error('Could not upload selected files — please check your connection.')
      }

      const mediaInserts = succeeded.map((item, idx) => ({
        day_id: dayId,
        author_id: authorId,
        media_type: item.mediaType,
        placement: item.mediaType === 'video' ? ('reel' as const) : ('post' as const),
        cloudinary_public_id: item.publicId,
        url: item.url,
        thumbnail_url: item.thumbnailUrl,
        caption: null,
        is_photo_of_the_day: existingCount === 0 && idx === 0 && item.mediaType === 'photo',
        duration_sec: item.durationSec,
        sort_order: existingCount + idx,
      }))

      const { error } = await supabase.from('media').insert(mediaInserts)
      if (error) throw error

      return { uploadedCount: succeeded.length, failedCount }
    },
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ['day', vars.dayId] })
      queryClient.invalidateQueries({ queryKey: ['days'] })
    },
  })
}
