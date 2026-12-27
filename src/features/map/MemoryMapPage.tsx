import { useEffect, useMemo, useState } from 'react'
import { Crosshair, MapPin, Search } from 'lucide-react'
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import MarkerClusterGroup from 'react-leaflet-cluster'
import 'leaflet/dist/leaflet.css'
import 'react-leaflet-cluster/dist/assets/MarkerCluster.css'
import 'react-leaflet-cluster/dist/assets/MarkerCluster.Default.css'
import { AppShell } from '@/components/layout/AppShell'
import { useDays, type DayWithMedia } from '@/features/days/useDays'
import { createPhotoMarkerIcon } from '@/features/map/components/PhotoMarkerIcon'
import { PlacePreviewCard } from '@/features/map/components/PlacePreviewCard'
import { cn } from '@/lib/utils'
import { useUiStore } from '@/stores/useUiStore'

const FILTER_CHIPS = [
  { key: 'all', label: 'All' },
  { key: 'cafes', label: 'Cafes' },
  { key: 'university', label: 'University' },
  { key: 'outings', label: 'Outings' },
  { key: 'favorites', label: 'Favorites' },
] as const

function MapViewportController({
  selectedDay,
  locateTarget,
  onClearSelection,
}: {
  selectedDay: DayWithMedia | undefined
  locateTarget: { lat: number; lng: number } | null
  onClearSelection: () => void
}) {
  const map = useMap()

  useMapEvents({
    click() {
      onClearSelection()
    },
  })

  useEffect(() => {
    const t = setTimeout(() => map.invalidateSize(), 150)
    return () => clearTimeout(t)
  }, [map])

  useEffect(() => {
    if (selectedDay?.latitude && selectedDay?.longitude) {
      map.flyTo([selectedDay.latitude, selectedDay.longitude], 15, { duration: 0.6 })
    }
  }, [selectedDay, map])

  useEffect(() => {
    if (locateTarget) {
      map.flyTo([locateTarget.lat, locateTarget.lng], 15, { duration: 0.6 })
    }
  }, [locateTarget, map])

  return null
}

export function MemoryMapPage() {
  const { data: days = [] } = useDays()
  const openComposer = useUiStore((s) => s.openComposer)
  const [search, setSearch] = useState('')
  const [activeFilter, setActiveFilter] = useState<string>('all')
  const [selectedDayId, setSelectedDayId] = useState<string | null>(null)
  const [locateTarget, setLocateTarget] = useState<{ lat: number; lng: number } | null>(null)

  const mappedDays = useMemo(() => {
    return days.filter((d) => {
      if (d.latitude === null || d.longitude === null) return false
      if (activeFilter === 'favorites' && !d.is_favorite) return false
      if (
        activeFilter !== 'all' &&
        activeFilter !== 'favorites' &&
        d.location_category !== activeFilter
      ) {
        return false
      }
      if (search.trim()) {
        const q = search.trim().toLowerCase()
        const haystack = `${d.location_name ?? ''} ${d.title} ${d.memory_date}`.toLowerCase()
        return haystack.includes(q)
      }
      return true
    })
  }, [days, activeFilter, search])

  const selectedDay: DayWithMedia | undefined = useMemo(() => {
    if (!selectedDayId) return undefined
    return mappedDays.find((d) => d.id === selectedDayId)
  }, [mappedDays, selectedDayId])

  const selectedVisitCount = useMemo(() => {
    if (!selectedDay?.location_name) return 1
    const key = selectedDay.location_name.trim().toLowerCase()
    return mappedDays.filter((d) => d.location_name?.trim().toLowerCase() === key).length || 1
  }, [mappedDays, selectedDay])

  const firstMapped = mappedDays[0]
  const center: [number, number] =
    firstMapped?.latitude && firstMapped?.longitude
      ? [firstMapped.latitude, firstMapped.longitude]
      : [31.2001, 29.9187]

  const handleLocateMe = () => {
    if (!navigator.geolocation) return
    navigator.geolocation.getCurrentPosition((pos) => {
      setLocateTarget({ lat: pos.coords.latitude, lng: pos.coords.longitude })
    })
  }

  return (
    <AppShell className="h-dvh overflow-hidden">
      {/* Full-Screen Warm-Toned Map Canvas */}
      <div className="absolute inset-0 z-0">
        <MapContainer
          center={center}
          zoom={13}
          zoomControl={false}
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            className="agape-map-tiles"
          />

          <MapViewportController
            selectedDay={selectedDay}
            locateTarget={locateTarget}
            onClearSelection={() => setSelectedDayId(null)}
          />

          <MarkerClusterGroup chunkedLoading>
            {mappedDays.map((day) => {
              const cover = day.media.find((m) => m.is_photo_of_the_day) ?? day.media[0]
              const thumb = cover?.thumbnail_url || cover?.url || null
              const isSelected = day.id === selectedDay?.id

              return (
                <Marker
                  key={day.id}
                  position={[day.latitude as number, day.longitude as number]}
                  icon={createPhotoMarkerIcon(thumb, day.media.length || 1, isSelected)}
                  eventHandlers={{
                    click: () => setSelectedDayId(day.id),
                  }}
                />
              )
            })}
          </MarkerClusterGroup>
        </MapContainer>
      </div>

      {/* Floating Top Search Bar & Filter Chips */}
      <header className="relative z-20 px-lg pt-lg flex flex-col gap-sm pointer-events-none">
        <div className="bg-surface border border-border rounded-full px-md py-sm shadow-sm flex items-center gap-sm pointer-events-auto">
          <Search className="w-4 h-4 text-on-surface-muted shrink-0" strokeWidth={1.75} />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search places or dates"
            placeholder="Search places or dates..."
            className="w-full bg-transparent border-none p-0 font-body text-body-md text-on-surface placeholder:text-on-surface-muted focus:outline-none focus:ring-0"
          />
        </div>

        <div
          className="flex items-center gap-xs overflow-x-auto pb-0.5 no-scrollbar pointer-events-auto"
          role="tablist"
          aria-label="Filter map pins"
        >
          {FILTER_CHIPS.map((chip) => {
            const active = activeFilter === chip.key
            return (
              <button
                key={chip.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveFilter(chip.key)}
                className={cn(
                  'px-md py-xs rounded-full font-label text-label-sm whitespace-nowrap shadow-sm transition-colors duration-150 cursor-pointer',
                  active
                    ? 'bg-terracotta-deep text-on-terracotta-deep'
                    : 'bg-surface border border-border text-on-surface-muted hover:text-on-surface',
                )}
              >
                {chip.label}
              </button>
            )
          })}
        </div>
      </header>

      {/* Spacer */}
      <div className="flex-1 pointer-events-none" />

      {/* Locate Me + Floating Bottom Preview Card (Above BottomNav) */}
      <div className="relative z-20 pb-24 flex flex-col gap-sm pointer-events-none">
        <div className="px-lg flex justify-end">
          <button
            type="button"
            onClick={handleLocateMe}
            aria-label="Center map on my location"
            className="w-10 h-10 rounded-full bg-surface border border-border shadow-sm flex items-center justify-center text-on-surface hover:bg-surface-subtle pointer-events-auto cursor-pointer"
          >
            <Crosshair className="w-4 h-4 text-terracotta-deep" strokeWidth={1.75} />
          </button>
        </div>

        <div className="pointer-events-auto">
          {selectedDay ? (
            <PlacePreviewCard
              day={selectedDay}
              visitCount={selectedVisitCount}
              onClose={() => setSelectedDayId(null)}
            />
          ) : mappedDays.length === 0 ? (
            <article className="mx-lg bg-surface border border-border rounded-card p-lg shadow-sm flex flex-col items-center text-center gap-sm">
              <div className="w-9 h-9 rounded-full bg-terracotta-tint text-terracotta-deep flex items-center justify-center">
                <MapPin className="w-4 h-4" strokeWidth={1.75} />
              </div>
              <h2 className="font-headline text-headline-md text-on-surface">
                No pinned places yet
              </h2>
              <p className="font-body text-body-sm text-on-surface-muted">
                Pin a cafe, campus spot, or outing when creating a memory to see it on our map.
              </p>
              <button
                type="button"
                onClick={() => openComposer('Post')}
                className="px-lg py-xs rounded-full bg-terracotta-deep text-on-terracotta-deep font-label text-label-md cursor-pointer"
              >
                Pin First Place
              </button>
            </article>
          ) : null}
        </div>
      </div>
    </AppShell>
  )
}
