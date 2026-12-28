/** A button's words, and its words while it works. Always as wide as the longer one, so nothing beside it moves. */
export function BusyWords({ busy, words, working }: { busy: boolean; words: string; working: string }) {
  return (
    <span className="inline-grid justify-items-center">
      <span className={`[grid-area:1/1] ${busy ? 'invisible' : ''}`}>{words}</span>
      <span className={`[grid-area:1/1] ${busy ? '' : 'invisible'}`}>{working}</span>
    </span>
  )
}
