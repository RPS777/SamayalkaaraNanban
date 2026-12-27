import { useId } from 'react'
import type { Schemas } from '../api/client'
import { Pill } from '../profile/AnswerBox'
import { words as en } from '../text'

type Taste = Schemas['Dish']['taste']

/** Shows the label, and corrects it with one tap. */
export function TastePicker({ label, value, onPick }: { label: string; value: Taste; onPick: (taste: Taste) => void }) {
  const id = useId()
  return (
    <div role="group" aria-labelledby={id} className="grid gap-2.5">
      <p id={id} className="text-[17px]">
        {label}
      </p>
      <div className="flex flex-wrap gap-2.5">
        {(['sweet', 'spicy', 'neither'] as const).map((taste) => (
          <Pill key={taste} on={taste === value} onClick={() => taste !== value && onPick(taste)}>
            {en.taste.names[taste]}
          </Pill>
        ))}
      </div>
    </div>
  )
}
