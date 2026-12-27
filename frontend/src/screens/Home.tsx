import { Screen } from '../components/Screen'
import { ServerStatus } from '../components/ServerStatus'
import { words as en } from '../text'

export function Home() {
  return (
    <Screen heading="home">
      <p>{en.comingSoon}</p>
      <ServerStatus />
    </Screen>
  )
}
