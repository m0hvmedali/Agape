import { useEffect, useRef, useState } from 'react'
import { Send, Square, Trash2 } from 'lucide-react'
import { uploadMediaToCloudinary } from '@/lib/cloudinary'

interface VoiceRecorderProps {
  onSendVoice: (url: string, durationSec: number) => Promise<void>
  onCancel: () => void
}

export function VoiceRecorder({ onSendVoice, onCancel }: VoiceRecorderProps) {
  const [recording, setRecording] = useState(true)
  const [elapsedSec, setElapsedSec] = useState(0)
  const [uploading, setUploading] = useState(false)
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])

  useEffect(() => {
    let active = true
    let streamRef: MediaStream | null = null

    async function start() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        if (!active) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
        streamRef = stream
        const recorder = new MediaRecorder(stream)
        mediaRecorderRef.current = recorder
        chunksRef.current = []

        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) chunksRef.current.push(e.data)
        }
        recorder.onstop = () => {
          const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' })
          setAudioBlob(blob)
          stream.getTracks().forEach((t) => t.stop())
        }
        recorder.start()
      } catch {
        onCancel()
      }
    }

    void start()
    return () => {
      active = false
      if (mediaRecorderRef.current?.state === 'recording') {
        mediaRecorderRef.current.stop()
      }
      streamRef?.getTracks().forEach((t) => t.stop())
    }
  }, [onCancel])

  useEffect(() => {
    if (!recording) return
    const timer = setInterval(() => setElapsedSec((s) => s + 1), 1000)
    return () => clearInterval(timer)
  }, [recording])

  const stopRecording = () => {
    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.stop()
    }
    setRecording(false)
  }

  const handleSend = async () => {
    if (!audioBlob) return
    setUploading(true)
    try {
      const file = new File([audioBlob], `voice-${Date.now()}.webm`, {
        type: audioBlob.type || 'audio/webm',
      })
      const uploaded = await uploadMediaToCloudinary(file)
      await onSendVoice(uploaded.url, Math.max(1, elapsedSec))
    } finally {
      setUploading(false)
    }
  }

  const mins = Math.floor(elapsedSec / 60)
  const secs = String(elapsedSec % 60).padStart(2, '0')

  return (
    <div className="flex items-center gap-sm w-full bg-terracotta-tint border border-terracotta/30 rounded-full px-md py-xs">
      <button
        type="button"
        onClick={onCancel}
        aria-label="Discard voice note"
        className="w-8 h-8 rounded-full bg-surface text-on-surface-muted flex items-center justify-center cursor-pointer"
      >
        <Trash2 className="w-4 h-4" strokeWidth={1.75} />
      </button>

      <div className="flex-1 flex items-center gap-sm">
        <span
          className={`w-2 h-2 rounded-full bg-terracotta ${recording ? 'animate-pulse' : ''}`}
          aria-hidden="true"
        />
        <span className="font-label text-label-md text-terracotta-deep tabular-nums">
          {recording ? 'Recording' : 'Ready'} · {mins}:{secs}
        </span>
      </div>

      {recording ? (
        <button
          type="button"
          onClick={stopRecording}
          aria-label="Stop recording"
          className="w-8 h-8 rounded-full bg-terracotta-deep text-on-terracotta-deep flex items-center justify-center cursor-pointer"
        >
          <Square className="w-3.5 h-3.5 fill-surface" strokeWidth={1.75} />
        </button>
      ) : (
        <button
          type="button"
          disabled={uploading || !audioBlob}
          onClick={handleSend}
          aria-label="Send voice note"
          className="w-8 h-8 rounded-full bg-terracotta-deep text-on-terracotta-deep flex items-center justify-center disabled:opacity-50 cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" strokeWidth={1.75} />
        </button>
      )}
    </div>
  )
}
