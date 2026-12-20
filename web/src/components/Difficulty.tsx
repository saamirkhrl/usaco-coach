export default function Difficulty({ d }: { d: number }) {
  return (
    <span className="inline-flex items-center gap-[3px]" role="img" aria-label={`Difficulty ${d} of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={`inline-block size-[6px] ${i <= d ? 'bg-ink' : 'bg-line'}`} />
      ))}
    </span>
  )
}
