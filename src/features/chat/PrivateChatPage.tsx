import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  ArrowLeft,
  ArrowUp,
  BookOpen,
  HeartPulse,
  Image as ImageIcon,
  MapPin,
  Mic,
  Pause,
  Play,
  Plus,
} from 'lucide-react'
import { Link } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import { useAuth } from '@/features/auth/useAuth'
import { SharedMemoryBubble } from '@/features/chat/components/SharedMemoryBubble'
import { VoiceRecorder } from '@/features/chat/components/VoiceRecorder'
import { useChat, useSendMessage, useToggleMessageReaction } from '@/features/chat/useChat'
import { useDays, useProfiles } from '@/features/days/useDays'
import { useSendLovePing } from '@/features/love-ping/useLovePing'
import { optimizeCloudinaryUrl, uploadMediaToCloudinary } from '@/lib/cloudinary'
import { cn } from '@/lib/utils'

const QUICK_EMOJIS = ['❤️', '☕️', '😂', '✨']

export function PrivateChatPage() {
  const { user } = useAuth()
  const { data: profiles = [] } = useProfiles()
  const { data: days = [] } = useDays()
  const { messages, reactions, isPartnerOnline } = useChat(user?.id)
  const sendMessage = useSendMessage()
  const toggleReaction = useToggleMessageReaction()
  const sendLovePing = useSendLovePing()

  const [text, setText] = useState('')
  const [attachOpen, setAttachOpen] = useState(false)
  const [recordingMode, setRecordingMode] = useState(false)
  const [showMemoryPicker, setShowMemoryPicker] = useState(false)
  const [activeReactionMsgId, setActiveReactionMsgId] = useState<string | null>(null)
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null)

  const photoInputRef = useRef<HTMLInputElement | null>(null)
  const bottomRef = useRef<HTMLDivElement | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  const partner = profiles.find((p) => p.id !== user?.id) ?? profiles[0]
  const partnerName = partner?.display_name ?? 'Partner'

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length])

  const handleSendText = async (e: FormEvent) => {
    e.preventDefault()
    if (!user || !text.trim()) return
    const body = text.trim()
    setText('')
    await sendMessage.mutateAsync({ senderId: user.id, messageType: 'text', body })
  }

  const handlePhotoUpload = async (file: File | undefined) => {
    if (!file || !user) return
    setAttachOpen(false)
    const uploaded = await uploadMediaToCloudinary(file)
    await sendMessage.mutateAsync({
      senderId: user.id,
      messageType: 'photo',
      mediaUrl: uploaded.url,
    })
  }

  const handleShareLocation = () => {
    if (!user || !navigator.geolocation) return
    setAttachOpen(false)
    navigator.geolocation.getCurrentPosition((pos) => {
      void sendMessage.mutateAsync({
        senderId: user.id,
        messageType: 'location',
        body: 'Shared current location',
        locationPayload: { lat: pos.coords.latitude, lng: pos.coords.longitude },
      })
    })
  }

  const toggleVoicePlay = (msgId: string, url: string) => {
    if (playingVoiceId === msgId) {
      audioRef.current?.pause()
      setPlayingVoiceId(null)
      return
    }
    if (audioRef.current) audioRef.current.pause()
    const audio = new Audio(url)
    audio.onended = () => setPlayingVoiceId(null)
    audioRef.current = audio
    void audio.play()
    setPlayingVoiceId(msgId)
  }

  return (
    <AppShell showBottomNav={false}>
      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-background/95 border-b border-border px-lg py-md flex items-center justify-between gap-md">
        <div className="flex items-center gap-sm min-w-0">
          <Link
            to="/"
            aria-label="Back to Our Book"
            className="inline-flex items-center justify-center w-9 h-9 rounded-full text-on-surface hover:bg-surface-subtle transition-colors duration-150 shrink-0"
          >
            <ArrowLeft className="w-5 h-5" strokeWidth={1.75} />
          </Link>

          <div className="relative shrink-0">
            <div className="w-10 h-10 rounded-full overflow-hidden border border-border bg-surface-subtle flex items-center justify-center">
              {partner?.avatar_url ? (
                <img
                  src={partner.avatar_url}
                  alt={partnerName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="font-headline text-title-sm text-terracotta-deep">
                  {partnerName[0]}
                </span>
              )}
            </div>
            {isPartnerOnline && (
              <span
                aria-label="Online"
                className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-success ring-2 ring-background"
              />
            )}
          </div>

          <div className="flex flex-col min-w-0">
            <h1 className="font-title text-title-sm text-on-surface truncate">{partnerName}</h1>
            <p className="font-label text-label-sm text-on-surface-muted truncate">
              {isPartnerOnline ? 'Online · ' : ''}
              {partner?.status_text || 'Thinking of you'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => sendLovePing.mutate(undefined)}
          disabled={sendLovePing.isPending}
          aria-label={`Send Love Ping to ${partnerName}`}
          className="love-ping-glow inline-flex items-center justify-center w-9 h-9 rounded-full bg-terracotta-tint text-terracotta-deep border border-terracotta/30 transition-transform duration-150 active:scale-95 shrink-0 cursor-pointer"
        >
          <HeartPulse className="w-4 h-4 text-terracotta" strokeWidth={2} />
        </button>
      </header>

      {/* Message Thread */}
      <main className="flex-1 px-lg py-lg pb-28 flex flex-col gap-lg overflow-y-auto">
        {messages.length === 0 ? (
          <div className="my-auto text-center py-2xl flex flex-col gap-xs">
            <p className="font-script text-script-md text-on-surface-muted">
              Our private line is quiet.
            </p>
            <p className="font-body text-body-sm text-on-surface-muted">
              Send a message, voice note, or shared memory to {partnerName}.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isMine = msg.sender_id === user?.id
            const msgReactions = reactions.filter((r) => r.target_id === msg.id)
            const myReaction = msgReactions.find((r) => r.user_id === user?.id)
            const sharedDay = msg.shared_day_id
              ? days.find((d) => d.id === msg.shared_day_id)
              : undefined
            const timeStr = new Date(msg.created_at).toLocaleTimeString([], {
              hour: 'numeric',
              minute: '2-digit',
            })

            return (
              <div
                key={msg.id}
                className={cn(
                  'flex flex-col max-w-[82%]',
                  isMine ? 'items-end self-end' : 'items-start',
                )}
              >
                <div
                  onClick={() =>
                    setActiveReactionMsgId((prev) => (prev === msg.id ? null : msg.id))
                  }
                  className="relative cursor-pointer"
                >
                  {msg.message_type === 'memory_share' && sharedDay ? (
                    <SharedMemoryBubble
                      day={sharedDay}
                      author={profiles.find((p) => p.id === sharedDay.author_id)}
                    />
                  ) : msg.message_type === 'voice' && msg.media_url ? (
                    <div className="bg-chat-received text-on-surface rounded-card rounded-bl-sm px-md py-md flex items-center gap-md w-64">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          toggleVoicePlay(msg.id, msg.media_url as string)
                        }}
                        aria-label="Play voice note"
                        className="w-9 h-9 rounded-full bg-surface border border-border text-terracotta-deep flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        {playingVoiceId === msg.id ? (
                          <Pause className="w-4 h-4 fill-terracotta-deep" strokeWidth={1.75} />
                        ) : (
                          <Play className="w-4 h-4 fill-terracotta-deep ml-0.5" strokeWidth={1.75} />
                        )}
                      </button>
                      <div className="flex-1 flex items-center gap-1 h-6" aria-hidden="true">
                        <span className="w-1 h-2.5 rounded-full bg-terracotta" />
                        <span className="w-1 h-4 rounded-full bg-terracotta" />
                        <span className="w-1 h-5 rounded-full bg-terracotta" />
                        <span className="w-1 h-3 rounded-full bg-terracotta" />
                        <span className="w-1 h-5 rounded-full bg-terracotta" />
                        <span className="w-1 h-4 rounded-full bg-on-surface-muted/35" />
                        <span className="w-1 h-2 rounded-full bg-on-surface-muted/35" />
                        <span className="w-1 h-4 rounded-full bg-on-surface-muted/35" />
                      </div>
                      <span className="font-label text-label-sm text-on-surface-muted tabular-nums shrink-0">
                        0:{String(msg.voice_duration_sec ?? 0).padStart(2, '0')}
                      </span>
                    </div>
                  ) : msg.message_type === 'photo' && msg.media_url ? (
                    <div className="rounded-card overflow-hidden border border-border bg-surface-subtle max-w-[240px]">
                      <img
                        src={optimizeCloudinaryUrl(msg.media_url, 600)}
                        alt="Shared chat photo"
                        className="w-full h-auto object-cover"
                      />
                    </div>
                  ) : (
                    <div
                      className={cn(
                        'rounded-card px-lg py-md',
                        isMine
                          ? 'bg-terracotta-deep text-on-terracotta-deep rounded-br-sm'
                          : 'bg-chat-received text-on-surface rounded-bl-sm',
                      )}
                    >
                      <p className="font-body text-body-md text-pretty">{msg.body}</p>
                    </div>
                  )}

                  {msgReactions.length > 0 && (
                    <span
                      className={cn(
                        'absolute -bottom-2.5 bg-surface border border-border rounded-full px-1.5 py-0.5 text-label-sm shadow-sm leading-none',
                        isMine ? 'left-3' : 'right-2',
                      )}
                    >
                      {msgReactions.map((r) => r.emoji).join('')}
                    </span>
                  )}
                </div>

                {activeReactionMsgId === msg.id && user && (
                  <div className="mt-xs flex items-center gap-xs bg-surface border border-border rounded-full px-sm py-xs shadow-sm">
                    {QUICK_EMOJIS.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => {
                          const targetLabel =
                            msg.message_type === 'voice'
                              ? 'رسالة صوتية'
                              : msg.message_type === 'photo'
                                ? 'صورة'
                                : msg.message_type === 'memory_share'
                                  ? 'ذكرى مشاركة'
                                  : (msg.body ?? '').slice(0, 50)
                          toggleReaction.mutate({
                            messageId: msg.id,
                            userId: user.id,
                            emoji,
                            currentEmoji: myReaction?.emoji,
                            targetLabel,
                          })
                          setActiveReactionMsgId(null)
                        }}
                        className="hover:scale-125 transition-transform cursor-pointer"
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                )}

                <span className="font-label text-label-sm text-on-surface-muted mt-sm tabular-nums">
                  {timeStr}
                  {isMine && msg.read_at ? ' · Read' : ''}
                </span>
              </div>
            )
          })
        )}
        <div ref={bottomRef} />
      </main>

      {/* Memory Share Picker */}
      {showMemoryPicker && user && (
        <div className="fixed bottom-20 inset-x-0 z-40 max-w-[448px] mx-auto px-lg">
          <div className="bg-surface border border-border rounded-card p-md shadow-md max-h-56 overflow-y-auto flex flex-col gap-xs">
            <div className="flex items-center justify-between pb-xs border-b border-border">
              <span className="font-title text-title-sm text-on-surface">Share a Memory</span>
              <button
                type="button"
                onClick={() => setShowMemoryPicker(false)}
                className="font-label text-label-sm text-on-surface-muted cursor-pointer"
              >
                Close
              </button>
            </div>
            {days.slice(0, 8).map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => {
                  setShowMemoryPicker(false)
                  void sendMessage.mutateAsync({
                    senderId: user.id,
                    messageType: 'memory_share',
                    sharedDayId: d.id,
                  })
                }}
                className="text-left px-sm py-xs rounded-sm hover:bg-surface-subtle font-body text-body-sm text-on-surface truncate cursor-pointer"
              >
                {d.memory_date} · {d.title}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Floating Attachment Popover */}
      {attachOpen && (
        <div className="fixed bottom-20 left-4 z-30 bg-surface border border-border rounded-card p-sm shadow-md grid grid-cols-2 gap-xs w-56">
          <button
            type="button"
            onClick={() => photoInputRef.current?.click()}
            className="flex items-center gap-sm px-md py-sm rounded-sm hover:bg-surface-subtle text-on-surface font-label text-label-md cursor-pointer"
          >
            <ImageIcon className="w-4 h-4 text-terracotta" strokeWidth={1.75} />
            <span>Photo</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setAttachOpen(false)
              setRecordingMode(true)
            }}
            className="flex items-center gap-sm px-md py-sm rounded-sm hover:bg-surface-subtle text-on-surface font-label text-label-md cursor-pointer"
          >
            <Mic className="w-4 h-4 text-terracotta" strokeWidth={1.75} />
            <span>Voice Note</span>
          </button>
          <button
            type="button"
            onClick={handleShareLocation}
            className="flex items-center gap-sm px-md py-sm rounded-sm hover:bg-surface-subtle text-on-surface font-label text-label-md cursor-pointer"
          >
            <MapPin className="w-4 h-4 text-terracotta" strokeWidth={1.75} />
            <span>Location</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setAttachOpen(false)
              setShowMemoryPicker(true)
            }}
            className="flex items-center gap-sm px-md py-sm rounded-sm hover:bg-surface-subtle text-on-surface font-label text-label-md cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-terracotta" strokeWidth={1.75} />
            <span>Memory</span>
          </button>
        </div>
      )}

      <input
        ref={photoInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => void handlePhotoUpload(e.target.files?.[0])}
      />

      {/* Bottom Input Bar */}
      <footer className="fixed bottom-0 inset-x-0 z-30 max-w-[448px] mx-auto bg-background/95 border-t border-border px-lg py-md">
        {recordingMode && user ? (
          <VoiceRecorder
            onCancel={() => setRecordingMode(false)}
            onSendVoice={async (url, durationSec) => {
              await sendMessage.mutateAsync({
                senderId: user.id,
                messageType: 'voice',
                mediaUrl: url,
                voiceDurationSec: durationSec,
              })
              setRecordingMode(false)
            }}
          />
        ) : (
          <form onSubmit={handleSendText} className="flex items-center gap-sm">
            <button
              type="button"
              onClick={() => setAttachOpen((p) => !p)}
              aria-label="Open attachment options"
              aria-expanded={attachOpen}
              className="w-9 h-9 rounded-full bg-surface border border-border text-on-surface hover:bg-surface-subtle flex items-center justify-center shrink-0 transition-colors duration-150 cursor-pointer"
            >
              <Plus className="w-5 h-5" strokeWidth={1.75} />
            </button>

            <div className="flex-1 bg-surface border border-border rounded-full px-md py-xs flex items-center gap-sm">
              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                aria-label={`Message ${partnerName}`}
                placeholder={`Message ${partnerName}...`}
                className="w-full bg-transparent border-none p-0 font-body text-body-md text-on-surface placeholder:text-on-surface-muted focus:outline-none focus:ring-0"
              />
              <button
                type="button"
                onClick={() => setRecordingMode(true)}
                aria-label="Record voice note"
                className="text-on-surface-muted hover:text-on-surface shrink-0 transition-colors duration-150 cursor-pointer"
              >
                <Mic className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>

            <button
              type="submit"
              disabled={!text.trim() || sendMessage.isPending}
              aria-label="Send message"
              className="w-9 h-9 rounded-full bg-terracotta-deep text-on-terracotta-deep hover:bg-terracotta flex items-center justify-center shrink-0 transition-colors duration-150 active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              <ArrowUp className="w-4 h-4" strokeWidth={2.25} />
            </button>
          </form>
        )}
      </footer>
    </AppShell>
  )
}
