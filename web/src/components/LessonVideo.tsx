import { youtubeEmbedUrl } from '../lib/youtube'

export default function LessonVideo({ url, title }: { url: string | null; title: string }) {
  if (!url) return null
  const embed = youtubeEmbedUrl(url)
  if (embed) {
    return (
      <iframe
        src={embed}
        title={`${title} video`}
        allow="encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        loading="lazy"
        className="mt-6 aspect-video w-full overflow-hidden rounded-[10px] border-0 bg-black"
      />
    )
  }
  return (
    <video
      controls
      preload="metadata"
      src={url}
      className="mt-6 aspect-video w-full rounded-[10px] bg-black"
    />
  )
}
