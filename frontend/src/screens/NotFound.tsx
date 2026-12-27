import { Link } from 'react-router-dom'
import { Screen } from '../components/Screen'
import { words as en } from '../text'

export function NotFound() {
  return (
    <Screen heading="notFound">
      <Link to="/" className="text-ink underline underline-offset-4">
        {en.goHome}
      </Link>
    </Screen>
  )
}
