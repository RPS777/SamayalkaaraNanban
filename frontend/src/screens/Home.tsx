import { Screen } from '../components/Screen'
import { ServerStatus } from '../components/ServerStatus'
import { en } from '../text/en'

export function Home() {
  return (
    <Screen heading="home">
      <p>{en.comingSoon}</p>
      <ServerStatus />
    </Screen>
  )
}
