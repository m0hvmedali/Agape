import imageCompression from 'browser-image-compression'
import { supabase } from '@/lib/supabase'
import type { MediaType } from '@/types/database'

interface CloudinarySignResponse {
  signature: string
  timestamp: number
  apiKey: string
  cloudName: string
  folder: string
}

export interface UploadedMediaResult {
  url: string
  publicId: string
  thumbnailUrl: string
  mediaType: MediaType
  durationSec: number | null
}

export async function compressImage(file: File): Promise<File> {
  if (!file.type.startsWith('image/')) {
    return file
  }

  return imageCompression(file, {
    maxSizeMB: 1.5,
    maxWidthOrHeight: 1920,
    useWebWorker: true,
    initialQuality: 0.85,
  })
}

export async function uploadMediaToCloudinary(file: File): Promise<UploadedMediaResult> {
  const isAudio =
    file.type.startsWith('audio/') ||
    /\.(mp3|m4a|wav|ogg|aac|flac)$/i.test(file.name)
  const isVideo = !isAudio && file.type.startsWith('video/')
  const mediaType: MediaType = isVideo ? 'video' : isAudio ? 'audio' : 'photo'

  const preparedFile = mediaType === 'photo' ? await compressImage(file) : file

  const { data: signData, error: signError } = await supabase.functions.invoke<CloudinarySignResponse>(
    'cloudinary-sign',
  )

  if (signError || !signData) {
    throw new Error(signError?.message || 'Unable to obtain Cloudinary upload signature')
  }

  const formData = new FormData()
  formData.append('file', preparedFile)
  formData.append('api_key', signData.apiKey)
  formData.append('timestamp', String(signData.timestamp))
  formData.append('signature', signData.signature)
  formData.append('folder', signData.folder)

  const resourceSegment = isAudio ? 'video' : 'auto'
  const endpoint = `https://api.cloudinary.com/v1_1/${signData.cloudName}/${resourceSegment}/upload`
  const response = await fetch(endpoint, {
    method: 'POST',
    body: formData,
  })

  if (!response.ok) {
    const errText = await response.text()
    throw new Error(`Cloudinary upload failed: ${errText}`)
  }

  const result = (await response.json()) as {
    secure_url: string
    public_id: string
    duration?: number
  }

  const thumbnailUrl = isAudio
    ? result.secure_url
    : isVideo
      ? result.secure_url.replace('/upload/', '/upload/so_0,f_jpg,q_auto,w_600/')
      : optimizeCloudinaryUrl(result.secure_url, 600)

  return {
    url: result.secure_url,
    publicId: result.public_id,
    thumbnailUrl,
    mediaType,
    durationSec: typeof result.duration === 'number' ? Math.round(result.duration) : null,
  }
}

export interface UploadedAttachmentResult {
  url: string
  fileType: 'photo' | 'video' | 'audio' | 'document'
  fileName: string
}

export async function uploadAttachmentToCloudinary(
  file: File,
): Promise<UploadedAttachmentResult> {
  const isAudio =
    file.type.startsWith('audio/') ||
    /\.(mp3|m4a|wav|ogg|aac|flac)$/i.test(file.name)
  const isVideo = !isAudio && file.type.startsWith('video/')
  const isImage = file.type.startsWith('image/')

  const preparedFile = isImage ? await compressImage(file) : file

  const { data: signData, error: signError } = await supabase.functions.invoke<CloudinarySignResponse>(
    'cloudinary-sign',
  )

  if (signError || !signData) {
    throw new Error(signError?.message || 'Unable to obtain Cloudinary upload signature')
  }

  const formData = new FormData()
  formData.append('file', preparedFile)
  formData.append('api_key', signData.apiKey)
  formData.append('timestamp', String(signData.timestamp))
  formData.append('signature', signData.signature)
  formData.append('folder', signData.folder)

  const resourceSegment = isImage ? 'image' : isVideo || isAudio ? 'video' : 'raw'
  const endpoint = `https://api.cloudinary.com/v1_1/${signData.cloudName}/${resourceSegment}/upload`
  const response = await fetch(endpoint, {
    method: 'POST',
    body: formData,
  })

  if (!response.ok) {
    const errText = await response.text()
    throw new Error(`Cloudinary upload failed: ${errText}`)
  }

  const result = (await response.json()) as {
    secure_url: string
  }

  return {
    url: result.secure_url,
    fileType: isImage ? 'photo' : isVideo ? 'video' : isAudio ? 'audio' : 'document',
    fileName: file.name,
  }
}

export function optimizeCloudinaryUrl(url: string, width = 900): string {
  if (!url || !url.includes('res.cloudinary.com') || !url.includes('/upload/')) {
    return url
  }
  if (url.includes('/upload/f_auto')) {
    return url
  }
  return url.replace('/upload/', `/upload/f_auto,q_auto,w_${width},c_limit/`)
}
