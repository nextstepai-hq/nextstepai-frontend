export const compactNumber = (n) => {
  if (typeof n !== 'number' || Number.isNaN(n)) return null
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, '')}K`
  return String(n)
}

/** One-line facts for a video in the list: "1.2M views · 3.9% liked · 28 min". */
export const videoMeta = (video) => [
  compactNumber(video?.stats?.views) ? `${compactNumber(video.stats.views)} views` : null,
  typeof video?.stats?.like_rate === 'number' ? `${video.stats.like_rate}% liked` : null,
  video?.duration && video.duration !== 'varies' ? video.duration : null,
].filter(Boolean).join(' · ')
