export default function SolvedTick({ solved }: { solved: boolean }) {
  return solved ? (
    <svg width="16" height="16" viewBox="0 0 16 16" role="img" aria-label="Solved" className="shrink-0">
      <circle cx="8" cy="8" r="8" fill="var(--color-bronze)" />
      <path d="M4.6 8.3l2.2 2.2 4.6-4.8" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ) : (
    <svg width="16" height="16" viewBox="0 0 16 16" role="img" aria-label="Not solved" className="shrink-0">
      <circle cx="8" cy="8" r="7.25" fill="none" stroke="var(--color-line)" strokeWidth="1.5" />
    </svg>
  )
}
