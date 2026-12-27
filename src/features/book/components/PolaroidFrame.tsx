import { Camera } from 'lucide-react'
import { optimizeCloudinaryUrl } from '@/lib/cloudinary'

interface PolaroidFrameProps {
  imageUrl: string | null
  caption: string
  alt: string
}

export function PolaroidFrame({ imageUrl, caption, alt }: PolaroidFrameProps) {
  return (
    <figure className="relative mx-auto w-60 pt-sm">
      {/* Translucent Beige Washi Tape */}
      <span
        aria-hidden="true"
        className="absolute top-0 left-3 z-20 w-12 h-4 bg-surface-subtle/90 border border-border/80 -rotate-12 shadow-sm"
      />
      <span
        aria-hidden="true"
        className="absolute top-0 right-3 z-20 w-12 h-4 bg-surface-subtle/90 border border-border/80 rotate-12 shadow-sm"
      />

      {/* Polaroid Frame (-2deg tilt) */}
      <div className="bg-surface border border-border p-sm pb-md shadow-md -rotate-2 flex flex-col gap-sm">
        <div className="aspect-square w-full bg-surface-subtle overflow-hidden border border-border/60 flex items-center justify-center">
          {imageUrl ? (
            <img
              src={optimizeCloudinaryUrl(imageUrl, 700)}
              alt={alt}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="flex flex-col items-center gap-xs text-on-surface-muted">
              <Camera className="w-6 h-6" strokeWidth={1.5} />
              <span className="font-label text-label-sm">No photo yet</span>
            </div>
          )}
        </div>
        <figcaption className="font-script text-script-md text-on-surface text-center px-xs">
          {caption || 'A quiet moment worth keeping.'}
        </figcaption>
      </div>
    </figure>
  )
}
