import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

// No rehype-raw: raw HTML from the API is never rendered.
// react-markdown's default urlTransform drops javascript: URLs; we keep it.
export default function Markdown({ children, className = '' }: { children: string; className?: string }) {
  return (
    <div className={`prose-uc ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a({ href, children: kids }) {
            const external = typeof href === 'string' && /^https?:\/\//i.test(href)
            return external ? (
              <a href={href} target="_blank" rel="noopener noreferrer">
                {kids}
              </a>
            ) : (
              <a href={href}>{kids}</a>
            )
          },
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  )
}
