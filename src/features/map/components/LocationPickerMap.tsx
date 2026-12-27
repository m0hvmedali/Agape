import { useEffect, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Search } from 'lucide-react'
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet'

interface LocationPickerMapProps {
  coords: { lat: number; lng: number } | null
  onChangeCoords: (coords: { lat: number; lng: number } | null) => void
  onSelectPlaceName?: (name: string) => void
}

interface NominatimResult {
  place_id: number
  display_name: string
  lat: string
  lon: string
}

const PICKER_PIN_ICON = L.divIcon({
  className: 'agape-photo-pin',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
  html: `
    <div class="w-7 h-7 rounded-full bg-terracotta-deep border-2 border-surface shadow-md flex items-center justify-center">
      <span class="w-2 h-2 rounded-full bg-surface"></span>
    </div>
  `,
})

function MapClickHandler({
  onPick,
}: {
  onPick: (coords: { lat: number; lng: number }) => void
}) {
  useMapEvents({
    click(e) {
      onPick({ lat: e.latlng.lat, lng: e.latlng.lng })
    },
  })
  return null
}

function MapFlyTo({ coords }: { coords: { lat: number; lng: number } | null }) {
  const map = useMap()

  useEffect(() => {
    const t = setTimeout(() => map.invalidateSize(), 150)
    return () => clearTimeout(t)
  }, [map])

  useEffect(() => {
    if (coords) {
      map.flyTo([coords.lat, coords.lng], 15, { duration: 0.6 })
    }
  }, [coords, map])

  return null
}

export function LocationPickerMap({
  coords,
  onChangeCoords,
  onSelectPlaceName,
}: LocationPickerMapProps) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<NominatimResult[]>([])
  const [searching, setSearching] = useState(false)

  const handleSearch = async () => {
    const q = query.trim()
    if (!q) return
    setSearching(true)
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=4&q=${encodeURIComponent(q)}`,
      )
      if (res.ok) {
        const data = (await res.json()) as NominatimResult[]
        setResults(data)
      }
    } finally {
      setSearching(false)
    }
  }

  const center: [number, number] = coords ? [coords.lat, coords.lng] : [31.2001, 29.9187]

  return (
    <div className="flex flex-col gap-xs">
      <div className="flex items-center gap-xs">
        <div className="flex-1 flex items-center gap-xs bg-surface border border-border rounded-sm px-sm py-xs">
          <Search className="w-3.5 h-3.5 text-on-surface-muted shrink-0" strokeWidth={1.75} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                void handleSearch()
              }
            }}
            placeholder="Search place on map (e.g. Smouha)…"
            className="w-full bg-transparent border-0 p-0 font-body text-body-sm text-on-surface placeholder:text-on-surface-muted focus:outline-none"
          />
        </div>
        <button
          type="button"
          disabled={searching}
          onClick={() => void handleSearch()}
          className="px-md py-xs rounded-sm bg-terracotta-tint text-terracotta-deep border border-terracotta/25 font-label text-label-sm shrink-0 cursor-pointer"
        >
          {searching ? '…' : 'Search'}
        </button>
      </div>

      {results.length > 0 && (
        <div className="bg-surface border border-border rounded-sm divide-y divide-border max-h-36 overflow-y-auto">
          {results.map((r) => (
            <button
              key={r.place_id}
              type="button"
              onClick={() => {
                onChangeCoords({ lat: Number(r.lat), lng: Number(r.lon) })
                const shortName = r.display_name.split(',')[0]?.trim()
                if (shortName && onSelectPlaceName) {
                  onSelectPlaceName(shortName)
                }
                setResults([])
              }}
              className="w-full text-left px-sm py-xs hover:bg-surface-subtle font-body text-body-sm text-on-surface truncate cursor-pointer"
            >
              {r.display_name}
            </button>
          ))}
        </div>
      )}

      <div className="h-48 w-full rounded-md overflow-hidden border border-border relative z-0">
        <MapContainer
          center={center}
          zoom={coords ? 15 : 12}
          zoomControl={false}
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            className="agape-map-tiles"
          />
          <MapClickHandler onPick={onChangeCoords} />
          <MapFlyTo coords={coords} />
          {coords && <Marker position={[coords.lat, coords.lng]} icon={PICKER_PIN_ICON} />}
        </MapContainer>
      </div>

      <div className="flex items-center justify-between gap-xs">
        <span className="font-label text-label-sm text-on-surface-muted">
          Tap anywhere on the map to drop or move the pin.
        </span>
        {coords && (
          <button
            type="button"
            onClick={() => onChangeCoords(null)}
            className="font-label text-label-sm text-terracotta-deep hover:underline shrink-0 cursor-pointer"
          >
            Clear pin
          </button>
        )}
      </div>
    </div>
  )
}
