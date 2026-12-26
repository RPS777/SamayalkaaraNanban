import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { AddGroceries } from './screens/AddGroceries'
import { Budget } from './screens/Budget'
import { Cook } from './screens/Cook'
import { Home } from './screens/Home'
import { Kitchen } from './screens/Kitchen'
import { NotFound } from './screens/NotFound'
import { Profile } from './screens/Profile'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="kitchen" element={<Kitchen />} />
          <Route path="cook" element={<Cook />} />
          <Route path="budget" element={<Budget />} />
          <Route path="profile" element={<Profile />} />
          <Route path="add" element={<AddGroceries />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
