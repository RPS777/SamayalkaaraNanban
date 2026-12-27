import { words as en } from '../text'

export function Logo() {
  return (
    <span className="flex min-h-11 items-center gap-2.5 text-[26px] leading-none font-bold">
      <svg aria-hidden="true" viewBox="0 0 28 28" className="size-7 fill-current">
        <circle cx="14" cy="14" r="12.5" className="fill-none stroke-current stroke-2" />
        <circle cx="14" cy="7.5" r="2.3" />
        <circle cx="20" cy="14" r="2.3" />
        <circle cx="14" cy="20.5" r="2.3" />
        <circle cx="8" cy="14" r="2.3" />
        <circle cx="14" cy="14" r="2.8" className="fill-accent" />
      </svg>
      {en.appName}
    </span>
  )
}
