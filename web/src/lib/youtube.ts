const HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtube-nocookie.com', 'www.youtube-nocookie.com'])
const ID = /^[A-Za-z0-9_-]{11}$/

function ok(id: string | null | undefined): string | null {
  return id && ID.test(id) ? id : null
}

export function youtubeId(url: string): string | null {
  if (typeof url !== 'string' || !url.trim()) return null
  let u: URL
  try {
    u = new URL(url.trim())
  } catch {
    return null
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null
  const host = u.hostname.toLowerCase()
  const parts = u.pathname.split('/').filter(Boolean)
  if (host === 'youtu.be') return parts.length === 1 ? ok(parts[0]) : null
  if (!HOSTS.has(host)) return null
  if (parts[0] === 'watch' && parts.length === 1) return ok(u.searchParams.get('v'))
  if ((parts[0] === 'shorts' || parts[0] === 'embed') && parts.length === 2) return ok(parts[1])
  return null
}

export function youtubeEmbedUrl(url: string): string | null {
  const id = youtubeId(url)
  return id ? `https://www.youtube-nocookie.com/embed/${id}?rel=0` : null
}
