import { useState } from 'react'
import imageManifest from '../generated/imageManifest.json'

const getManifestEntry = (src) => {
  if (!src || typeof src !== 'string') return null
  if (imageManifest[src]) return imageManifest[src]
  try {
    const decodedSrc = decodeURIComponent(src)
    if (imageManifest[decodedSrc]) return imageManifest[decodedSrc]
  } catch {
    return null
  }
  return null
}

const toSrcSet = (variants) => variants.map((variant) => `${variant.url} ${variant.width}w`).join(', ')

const AdaptiveImage = ({
  src,
  alt = '',
  className = '',
  imgClassName = '',
  sizes = '(max-width: 768px) 100vw, 1200px',
  priority = false,
  fill = false,
  placeholder = true,
  reserveAspect = false,
  width,
  height,
  style,
}) => {
  const [loaded, setLoaded] = useState(false)
  const entry = getManifestEntry(src)
  const intrinsicWidth = width || entry?.width
  const intrinsicHeight = height || entry?.height
  const avifVariants = entry?.variants?.avif || []
  const webpVariants = entry?.variants?.webp || []
  const showPlaceholder = placeholder && Boolean(entry?.blur)

  const rootStyle = reserveAspect && intrinsicWidth && intrinsicHeight
    ? { aspectRatio: `${intrinsicWidth} / ${intrinsicHeight}`, ...style }
    : style

  return (
    <span className={`${fill ? 'absolute inset-0' : 'relative'} block overflow-hidden ${className}`} style={rootStyle}>
      {showPlaceholder ? (
        <img
          src={entry.blur}
          alt=""
          aria-hidden="true"
          className={`absolute inset-0 h-full w-full scale-110 object-cover blur-md transition-opacity duration-700 ${loaded ? 'opacity-0' : 'opacity-100'}`}
        />
      ) : null}
      <picture className="block h-full w-full">
        {avifVariants.length ? (
          <source type="image/avif" srcSet={toSrcSet(avifVariants)} sizes={sizes} />
        ) : null}
        {webpVariants.length ? (
          <source type="image/webp" srcSet={toSrcSet(webpVariants)} sizes={sizes} />
        ) : null}
        <img
          ref={(element) => {
            if (priority && element) element.setAttribute('fetchpriority', 'high')
          }}
          src={src}
          alt={alt}
          width={intrinsicWidth}
          height={intrinsicHeight}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setLoaded(true)}
          className={`${imgClassName} ${loaded ? 'opacity-100' : 'opacity-0'}`}
          style={{ transition: 'opacity 600ms ease, transform 600ms ease' }}
        />
      </picture>
    </span>
  )
}

export default AdaptiveImage
