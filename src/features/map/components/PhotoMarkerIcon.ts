import L from 'leaflet'
import { optimizeCloudinaryUrl } from '@/lib/cloudinary'

export function createPhotoMarkerIcon(
  imageUrl: string | null,
  count: number,
  isSelected: boolean,
): L.DivIcon {
  const size = isSelected ? 56 : 44
  const ringClass = isSelected
    ? 'ring-4 ring-terracotta/40 scale-105'
    : 'ring-4 ring-terracotta/20'

  const safeImg = imageUrl
    ? `<img src="${optimizeCloudinaryUrl(imageUrl, 200)}" alt="" class="w-full h-full rounded-full object-cover" />`
    : `<div class="w-full h-full rounded-full bg-terracotta-tint flex items-center justify-center text-terracotta-deep font-label text-xs">★</div>`

  const countBadge =
    count > 1
      ? `<span class="absolute -top-1 -right-1 w-5 h-5 rounded-full ${
          isSelected ? 'bg-terracotta-deep' : 'bg-on-surface'
        } text-surface font-label text-[11px] flex items-center justify-center border border-surface tabular-nums">${count}</span>`
      : ''

  return L.divIcon({
    className: 'agape-photo-pin',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `
      <div class="relative w-full h-full rounded-full p-0.5 bg-surface ${ringClass} shadow-md transition-transform duration-150">
        ${safeImg}
        ${countBadge}
      </div>
    `,
  })
}
