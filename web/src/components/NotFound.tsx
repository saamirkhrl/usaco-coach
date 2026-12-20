import { Link } from 'react-router-dom'

export default function NotFound({
  message = 'Page not found.',
  linkText = 'Back to the Bronze path',
  to = '/',
}: {
  message?: string
  linkText?: string
  to?: string
}) {
  return (
    <div className="py-8">
      <h1>{message}</h1>
      <p className="mt-3">
        <Link to={to} className="text-bronze underline">
          {linkText}
        </Link>
      </p>
    </div>
  )
}
