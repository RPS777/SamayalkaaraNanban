import { Link } from 'react-router-dom'
import { Screen } from '../components/Screen'
import { en } from '../text/en'

export function NotFound() {
  return (
    <Screen heading="notFound">
      <Link to="/" className="text-ink underline underline-offset-4">
        {en.goHome}
      </Link>
    </Screen>
  )
}
