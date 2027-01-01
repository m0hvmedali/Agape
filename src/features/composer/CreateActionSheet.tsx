import { useEffect, useRef, useState } from 'react'
import { Calendar, ChevronRight, MapPin, Music, Plus, Upload, X } from 'lucide-react'
import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/features/auth/useAuth'
import { useCreateMemory } from '@/features/days/useDays'
import { useCreateEvent } from '@/features/events/useEvents'
import { LocationPickerMap } from '@/features/map/components/LocationPickerMap'
import { cn } from '@/lib/utils'
import { type ComposerTab, useUiStore } from '@/stores/useUiStore'
import type { EventCategory, LocationCategory, MoodCategory } from '@/types/database'

const COMPOSER_TABS: ComposerTab[] = ['Post', 'Reel', 'Secret', 'Event', 'Note']

const VIBE_PRESETS: { label: string; mood: MoodCategory }[] = [
  { label: 'Cozy', mood: 'calm' },
  { label: 'University', mood: 'productive' },
  { label: 'Late Night', mood: 'romantic' },
  { label: 'Adventure', mood: 'adventure' },
  { label: 'Coffee', mood: 'calm' },
]

const LOCATION_CATEGORIES: { value: LocationCategory; label: string }[] = [
  { value: 'cafes', label: 'Cafes' },
  { value: 'university', label: 'University' },
  { value: 'outings', label: 'Outings' },
  { value: 'favorites', label: 'Favorites' },
]

export function CreateActionSheet() {
  const navigate = useNavigate()
  const { composerOpen, composerTab, composerPrefill, setComposerTab, closeComposer } =
    useUiStore()
  const { user } = useAuth()
  const createMemory = useCreateMemory()
  const createEvent = useCreateEvent()
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const songInputRef = useRef<HTMLInputElement | null>(null)

  const [files, setFiles] = useState<File[]>([])
  const [previews, setPreviews] = useState<string[]>([])
  const [title, setTitle] = useState('')
  const [caption, setCaption] = useState('')
  const [memoryDate, setMemoryDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [showDatePicker, setShowDatePicker] = useState(false)
  const [showLocationPicker, setShowLocationPicker] = useState(false)
  const [locationName, setLocationName] = useState('')
  const [locationCategory, setLocationCategory] = useState<LocationCategory>('cafes')
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null)
  const [selectedVibe, setSelectedVibe] = useState(VIBE_PRESETS[0])
  const [dualReflections, setDualReflections] = useState(true)
  const [songTitle, setSongTitle] = useState('')
  const [songArtist, setSongArtist] = useState('')
  const [songFile, setSongFile] = useState<File | null>(null)
  const [quoteText, setQuoteText] = useState('')
  const [bestMoment, setBestMoment] = useState('')
  const [eventStartsAt, setEventStartsAt] = useState('')
  const [eventCategory, setEventCategory] = useState<EventCategory>('outing')
  const [eventReminder, setEventReminder] = useState(true)
  const [uploadProgress, setUploadProgress] = useState<{ done: number; total: number } | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  useEffect(() => {
    if (composerOpen && composerPrefill) {
      if (composerPrefill.title) setTitle(composerPrefill.title)
      if (composerPrefill.locationName) {
        setLocationName(composerPrefill.locationName)
        setShowLocationPicker(true)
      }
    }
  }, [composerOpen, composerPrefill])

  if (!composerOpen) return null

  const handleFilesSelected = (selected: FileList | null) => {
    if (!selected) return
    const nextFiles = Array.from(selected)
    const nextPreviews = nextFiles.map((f) => URL.createObjectURL(f))
    setFiles((prev) => [...prev, ...nextFiles])
    setPreviews((prev) => [...prev, ...nextPreviews])
  }

  const removePhoto = (index: number) => {
    URL.revokeObjectURL(previews[index])
    setFiles((prev) => prev.filter((_, i) => i !== index))
    setPreviews((prev) => prev.filter((_, i) => i !== index))
  }

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) return
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude })
        if (!locationName) setLocationName('Pinned Spot')
      },
      () => {
        setErrorMsg('Could not access GPS location — enter a place name manually.')
      },
    )
  }

  const resetAndClose = () => {
    previews.forEach((url) => URL.revokeObjectURL(url))
    setFiles([])
    setPreviews([])
    setTitle('')
    setCaption('')
    setLocationName('')
    setCoords(null)
    setSongTitle('')
    setSongArtist('')
    setSongFile(null)
    if (songInputRef.current) songInputRef.current.value = ''
    setQuoteText('')
    setBestMoment('')
    setUploadProgress(null)
    setErrorMsg(null)
    closeComposer()
  }

  const handlePublish = async () => {
    if (!user) return
    setErrorMsg(null)

    try {
      if (composerTab === 'Event') {
        if (!title.trim() || !eventStartsAt) {
          setErrorMsg('Please add an event title and start date/time.')
          return
        }
        await createEvent.mutateAsync({
          authorId: user.id,
          title,
          category: eventCategory,
          startsAt: new Date(eventStartsAt).toISOString(),
          locationName,
          reminderEnabled: eventReminder,
        })
        resetAndClose()
        return
      }

      await createMemory.mutateAsync({
        authorId: user.id,
        title: title || locationName || 'Quiet Memory',
        caption,
        memoryDate,
        vibe: selectedVibe.label,
        moodCategory: selectedVibe.mood,
        locationName,
        locationCategory,
        latitude: coords?.lat ?? null,
        longitude: coords?.lng ?? null,
        dualReflectionsEnabled: dualReflections,
        songTitle,
        songArtist,
        songFile,
        quoteText,
        bestMoment,
        wishId: composerPrefill?.wishId,
        placement: composerTab === 'Reel' ? 'reel' : 'post',
        files,
        onProgress: (done, total) => setUploadProgress({ done, total }),
      })
      resetAndClose()
    } catch (err) {
      setUploadProgress(null)
      setErrorMsg(err instanceof Error ? err.message : 'Could not publish memory')
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="New Memory Composer"
      className="fixed inset-0 z-50 bg-on-surface/40 flex justify-center"
    >
      <div className="w-full max-w-[448px] bg-background rounded-t-lg border-t border-x border-border mt-lg flex flex-col overflow-hidden">
        {/* Drag Handle & Header */}
        <header className="bg-background px-lg pt-sm pb-md border-b border-border flex flex-col gap-md">
          <div className="flex justify-center">
            <span className="w-10 h-1 rounded-full bg-border" aria-hidden="true" />
          </div>

          <div className="flex items-center justify-between">
            <h1 className="font-headline text-headline-md text-on-surface">New Memory</h1>
            <button
              type="button"
              onClick={resetAndClose}
              aria-label="Close composer"
              className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface border border-border text-on-surface hover:bg-surface-subtle transition-colors duration-150 cursor-pointer"
            >
              <X className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>

          {/* 5 Segmented Pill Options */}
          <div className="flex items-center gap-xs overflow-x-auto pb-0.5 no-scrollbar" role="tablist">
            {COMPOSER_TABS.map((tab) => {
              const active = tab === composerTab
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setComposerTab(tab)}
                  className={cn(
                    'px-md py-xs rounded-full font-label text-label-md whitespace-nowrap transition-colors duration-150 cursor-pointer',
                    active
                      ? 'bg-terracotta-deep text-on-terracotta-deep'
                      : 'bg-surface border border-border text-on-surface-muted hover:text-on-surface',
                  )}
                >
                  {tab}
                </button>
              )
            })}
          </div>
        </header>

        {/* Composer Body */}
        <main className="flex-1 px-lg py-lg pb-24 flex flex-col gap-lg overflow-y-auto">
          {composerTab === 'Secret' && (
            <div className="bg-terracotta-tint border border-terracotta/25 rounded-card px-lg py-md flex items-center justify-between gap-sm">
              <p className="font-body text-body-sm text-terracotta-deep">
                Seal a time-locked text, photo, video, or voice capsule in Secrets.
              </p>
              <Button
                size="sm"
                onClick={() => {
                  resetAndClose()
                  navigate('/secrets')
                }}
              >
                Open Secrets
              </Button>
            </div>
          )}

          {composerTab === 'Note' && (
            <div className="bg-terracotta-tint border border-terracotta/25 rounded-card px-lg py-md flex items-center justify-between gap-sm">
              <p className="font-body text-body-sm text-terracotta-deep">
                Create a collaborative block page in Our Notion.
              </p>
              <Button
                size="sm"
                onClick={() => {
                  resetAndClose()
                  navigate('/notion')
                }}
              >
                Open Notion
              </Button>
            </div>
          )}

          {composerTab === 'Event' && (
            <div className="flex flex-col gap-md">
              <div className="flex flex-col gap-xs">
                <label htmlFor="event-title" className="font-label text-label-md text-on-surface">
                  Event Title
                </label>
                <input
                  id="event-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. End of Finals Celebration"
                  className="w-full rounded-card bg-surface border border-border px-lg py-sm font-body text-body-md text-on-surface"
                />
              </div>

              <div className="flex flex-col gap-xs">
                <label htmlFor="event-starts" className="font-label text-label-md text-on-surface">
                  Date &amp; Time
                </label>
                <input
                  id="event-starts"
                  type="datetime-local"
                  value={eventStartsAt}
                  onChange={(e) => setEventStartsAt(e.target.value)}
                  className="w-full rounded-card bg-surface border border-border px-lg py-sm font-body text-body-sm text-on-surface"
                />
              </div>

              <div className="flex flex-col gap-xs">
                <label htmlFor="event-loc" className="font-label text-label-md text-on-surface">
                  Location (optional)
                </label>
                <input
                  id="event-loc"
                  type="text"
                  value={locationName}
                  onChange={(e) => setLocationName(e.target.value)}
                  placeholder="e.g. Doe Library"
                  className="w-full rounded-card bg-surface border border-border px-lg py-sm font-body text-body-md text-on-surface"
                />
              </div>

              <div className="flex flex-wrap gap-xs">
                {(['outing', 'university', 'anniversary', 'travel', 'other'] as const).map(
                  (cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setEventCategory(cat)}
                      className={cn(
                        'px-md py-xs rounded-full border font-label text-label-sm capitalize cursor-pointer',
                        eventCategory === cat
                          ? 'bg-terracotta-tint text-terracotta-deep border-terracotta/30'
                          : 'bg-surface text-on-surface-muted border-border',
                      )}
                    >
                      {cat}
                    </button>
                  ),
                )}
              </div>

              <label className="flex items-center justify-between bg-surface border border-border rounded-card px-lg py-md cursor-pointer">
                <span className="font-title text-title-sm text-on-surface">Reminder Bell</span>
                <input
                  type="checkbox"
                  checked={eventReminder}
                  onChange={(e) => setEventReminder(e.target.checked)}
                  className="w-4 h-4 accent-terracotta"
                />
              </label>
            </div>
          )}

          {/* Multi-Media Upload Grid */}
          <section aria-label="Selected media" className="flex flex-col gap-sm">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-on-surface">Photos &amp; Videos</span>
              <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                {files.length} selected
              </span>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*"
              multiple
              className="hidden"
              onChange={(e) => handleFilesSelected(e.target.files)}
            />

            <div className="grid grid-cols-3 gap-sm items-stretch">
              {previews.map((src, idx) => (
                <div
                  key={src}
                  className="relative aspect-[4/5] rounded-md overflow-hidden border border-border bg-surface-subtle"
                >
                  {files[idx]?.type.startsWith('video/') ? (
                    <video
                      src={src}
                      muted
                      playsInline
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <img src={src} alt={`Selected ${idx + 1}`} className="w-full h-full object-cover" />
                  )}
                  <button
                    type="button"
                    onClick={() => removePhoto(idx)}
                    aria-label={`Remove media ${idx + 1}`}
                    className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-on-surface/70 text-surface flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" strokeWidth={2} />
                  </button>
                </div>
              ))}

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Add photos or videos"
                className="aspect-[4/5] rounded-md border border-dashed border-terracotta/45 bg-terracotta-tint/50 hover:bg-terracotta-tint flex flex-col items-center justify-center gap-xs text-terracotta-deep transition-colors duration-150 cursor-pointer"
              >
                <Plus className="w-5 h-5" strokeWidth={2} />
                <span className="font-label text-label-sm">Add media</span>
              </button>
            </div>
          </section>

          {/* Title & Caption */}
          <section className="flex flex-col gap-sm">
            <label htmlFor="memory-title" className="font-label text-label-md text-on-surface">
              Title
            </label>
            <input
              id="memory-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Coffee & Quiet Rain"
              className="w-full rounded-card bg-surface border border-border px-lg py-sm font-body text-body-md text-on-surface placeholder:text-on-surface-muted focus:outline-none focus:border-terracotta focus:ring-1 focus:ring-terracotta"
            />

            <label htmlFor="memory-caption" className="font-label text-label-md text-on-surface mt-xs">
              Caption
            </label>
            <textarea
              id="memory-caption"
              rows={3}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Write a caption or quiet thought..."
              className="w-full rounded-card bg-surface border border-border px-lg py-md font-body text-body-md text-on-surface placeholder:text-on-surface-muted focus:outline-none focus:border-terracotta focus:ring-1 focus:ring-terracotta resize-none"
            />
          </section>

          {/* Date & Location Picker Rows */}
          <section className="bg-surface border border-border rounded-card divide-y divide-border overflow-hidden">
            <button
              type="button"
              onClick={() => setShowDatePicker((p) => !p)}
              className="w-full px-lg py-md flex items-center justify-between gap-md hover:bg-surface-subtle/50 transition-colors duration-150 cursor-pointer"
            >
              <div className="flex items-center gap-md">
                <span className="w-8 h-8 rounded-full bg-background border border-border flex items-center justify-center text-on-surface">
                  <Calendar className="w-4 h-4" strokeWidth={1.75} />
                </span>
                <span className="font-body text-body-md text-on-surface">Date</span>
              </div>
              <div className="flex items-center gap-xs text-on-surface-muted">
                <span className="font-body text-body-sm text-on-surface-muted tabular-nums">
                  {memoryDate}
                </span>
                <ChevronRight className="w-4 h-4" strokeWidth={1.75} />
              </div>
            </button>

            {showDatePicker && (
              <div className="px-lg py-sm bg-background/60">
                <input
                  type="date"
                  value={memoryDate}
                  onChange={(e) => setMemoryDate(e.target.value)}
                  className="w-full rounded-sm bg-surface border border-border px-md py-xs font-body text-body-sm text-on-surface"
                />
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowLocationPicker((p) => !p)}
              className="w-full px-lg py-md flex items-center justify-between gap-md hover:bg-surface-subtle/50 transition-colors duration-150 cursor-pointer"
            >
              <div className="flex items-center gap-md">
                <span className="w-8 h-8 rounded-full bg-terracotta-tint border border-terracotta/25 flex items-center justify-center text-terracotta-deep">
                  <MapPin className="w-4 h-4" strokeWidth={1.75} />
                </span>
                <span className="font-body text-body-md text-on-surface">Location</span>
              </div>
              <div className="flex items-center gap-xs">
                <span className="font-body text-body-sm text-terracotta-deep truncate max-w-[140px]">
                  {locationName || 'Add place'}
                </span>
                <ChevronRight className="w-4 h-4 text-on-surface-muted" strokeWidth={1.75} />
              </div>
            </button>

            {showLocationPicker && (
              <div className="px-lg py-md bg-background/60 flex flex-col gap-sm">
                <input
                  type="text"
                  value={locationName}
                  onChange={(e) => setLocationName(e.target.value)}
                  placeholder="Place name (e.g. Smouha Cafe)"
                  className="w-full rounded-sm bg-surface border border-border px-md py-xs font-body text-body-sm text-on-surface"
                />
                <div className="flex flex-wrap gap-xs">
                  {LOCATION_CATEGORIES.map((cat) => (
                    <button
                      key={cat.value}
                      type="button"
                      onClick={() => setLocationCategory(cat.value)}
                      className={cn(
                        'px-sm py-0.5 rounded-full font-label text-label-sm border cursor-pointer',
                        locationCategory === cat.value
                          ? 'bg-terracotta-tint text-terracotta-deep border-terracotta/30'
                          : 'bg-surface text-on-surface-muted border-border',
                      )}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleUseCurrentLocation}
                  className="self-start font-label text-label-sm text-terracotta-deep hover:underline cursor-pointer"
                >
                  {coords
                    ? `GPS pinned (${coords.lat.toFixed(3)}, ${coords.lng.toFixed(3)})`
                    : 'Use Current GPS Location'}
                </button>
                <LocationPickerMap
                  coords={coords}
                  onChangeCoords={setCoords}
                  onSelectPlaceName={(name) => {
                    if (!locationName.trim()) setLocationName(name)
                  }}
                />
              </div>
            )}
          </section>

          {/* Vibe Tag Horizontal Chips */}
          <section aria-label="Vibe tags" className="flex flex-col gap-sm">
            <span className="font-label text-label-md text-on-surface">Vibe</span>
            <div className="flex items-center gap-sm overflow-x-auto pb-0.5 no-scrollbar">
              {VIBE_PRESETS.map((vibe) => {
                const pressed = selectedVibe.label === vibe.label
                return (
                  <button
                    key={vibe.label}
                    type="button"
                    aria-pressed={pressed}
                    onClick={() => setSelectedVibe(vibe)}
                    className={cn(
                      'px-md py-xs rounded-full border font-label text-label-sm whitespace-nowrap transition-colors duration-150 cursor-pointer',
                      pressed
                        ? 'bg-terracotta-tint text-on-terracotta-tint border-terracotta/30'
                        : 'bg-surface text-on-surface-muted border-border hover:text-on-surface',
                    )}
                  >
                    {vibe.label}
                  </button>
                )
              })}
            </div>
          </section>

          {/* Optional Scrapbook Details */}
          <details className="bg-surface border border-border rounded-card px-lg py-md">
            <summary className="font-title text-title-sm text-on-surface cursor-pointer">
              Song, Quote &amp; Best Moment (Optional)
            </summary>
            <div className="mt-md flex flex-col gap-sm">
              <input
                type="text"
                value={songTitle}
                onChange={(e) => setSongTitle(e.target.value)}
                placeholder="Song of the Day title"
                className="w-full rounded-sm bg-background border border-border px-md py-xs font-body text-body-sm"
              />
              <input
                type="text"
                value={songArtist}
                onChange={(e) => setSongArtist(e.target.value)}
                placeholder="Artist"
                className="w-full rounded-sm bg-background border border-border px-md py-xs font-body text-body-sm"
              />
              <input
                ref={songInputRef}
                type="file"
                accept="audio/*,.mp3,.m4a,.wav,.ogg,.aac,.flac"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null
                  setSongFile(file)
                  if (file && !songTitle.trim()) {
                    setSongTitle(file.name.replace(/\.[^/.]+$/, ''))
                  }
                }}
              />
              {songFile ? (
                <div className="rounded-sm border border-terracotta/40 bg-terracotta-tint/40 px-md py-xs flex items-center justify-between gap-sm">
                  <div className="flex items-center gap-xs min-w-0">
                    <Music className="w-3.5 h-3.5 text-terracotta-deep shrink-0" strokeWidth={1.75} />
                    <span className="font-body text-body-sm text-on-surface truncate">
                      {songFile.name}
                    </span>
                  </div>
                  <button
                    type="button"
                    aria-label="Remove song file"
                    onClick={() => {
                      setSongFile(null)
                      if (songInputRef.current) songInputRef.current.value = ''
                    }}
                    className="w-6 h-6 rounded-full bg-surface border border-border flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <X className="w-3 h-3" strokeWidth={1.75} />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => songInputRef.current?.click()}
                  className="w-full rounded-sm border border-dashed border-terracotta/45 bg-terracotta-tint/40 hover:bg-terracotta-tint px-md py-xs flex items-center justify-center gap-xs text-terracotta-deep font-label text-label-sm cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>Upload song file (.mp3, .m4a, .wav)</span>
                </button>
              )}
              <input
                type="text"
                value={quoteText}
                onChange={(e) => setQuoteText(e.target.value)}
                placeholder="Quote of the Day"
                className="w-full rounded-sm bg-background border border-border px-md py-xs font-body text-body-sm"
              />
              <input
                type="text"
                value={bestMoment}
                onChange={(e) => setBestMoment(e.target.value)}
                placeholder="Best moment"
                className="w-full rounded-sm bg-background border border-border px-md py-xs font-body text-body-sm"
              />
            </div>
          </details>

          {/* Toggle Switch: Enable Dual Reflections */}
          <section className="bg-surface border border-border rounded-card px-lg py-md flex items-center justify-between gap-md">
            <div className="flex flex-col gap-0.5 min-w-0">
              <span className="font-title text-title-sm text-on-surface">
                Enable Dual Reflections
              </span>
              <span className="font-body text-body-sm text-on-surface-muted">
                My View / Your View stays private until both write
              </span>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={dualReflections}
              aria-label="Enable Dual Reflections"
              onClick={() => setDualReflections((p) => !p)}
              className={cn(
                'relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full p-0.5 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta',
                dualReflections ? 'bg-terracotta' : 'bg-border',
              )}
            >
              <span
                className={cn(
                  'pointer-events-none inline-block h-6 w-6 rounded-full bg-surface shadow-sm transition-transform duration-150',
                  dualReflections ? 'translate-x-5' : 'translate-x-0',
                )}
              />
            </button>
          </section>

          {errorMsg && (
            <p role="alert" className="font-body text-body-sm text-error">
              {errorMsg}
            </p>
          )}
        </main>

        {/* Fixed Bottom Primary Action Bar */}
        <footer className="sticky bottom-0 z-20 bg-background/95 border-t border-border px-lg py-md">
          <Button
            type="button"
            disabled={createMemory.isPending || createEvent.isPending}
            onClick={handlePublish}
            className="w-full"
          >
            {composerTab === 'Event'
              ? createEvent.isPending
                ? 'Saving Event…'
                : 'Publish Event'
              : createMemory.isPending
                ? uploadProgress
                  ? `Uploading ${uploadProgress.done} / ${uploadProgress.total}…`
                  : 'Publishing Memory…'
                : 'Publish Memory'}
          </Button>
        </footer>
      </div>
    </div>
  )
}
