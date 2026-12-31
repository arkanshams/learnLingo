import { lazy, Suspense, useEffect, useState } from 'react'
import { Route, Switch, useLocation } from 'wouter'
import { Nav } from './components/Nav.tsx'
import { useToast } from './lib/toast.ts'
import { Home } from './pages/Home.tsx'
import { Practice } from './pages/Practice.tsx'
import { Quiz } from './pages/Quiz.tsx'
import { Run } from './pages/Run.tsx'
import { Words } from './pages/Words.tsx'
import { StoreProvider, useStore } from './store.tsx'

const Admin = lazy(() => import('./admin/Admin.tsx'))

function Screens() {
  const [path] = useLocation()
  const { ready } = useStore()
  const [quizOn, setQuizOn] = useState(false)
  useEffect(() => { void scrollTo(0, 0) }, [path])
  if (!ready) return null
  const fullScreen = /^\/(practice\/.|admin)/.test(path) || (quizOn && path === '/quiz')
  return (
    <>
      <Suspense>
        <Switch>
          <Route path="/words"><Words /></Route>
          <Route path="/practice"><Practice /></Route>
          <Route path="/practice/:id">{({ id }) => <Run key={id} sessionId={id === 'today' ? null : id} />}</Route>
          <Route path="/quiz"><Quiz onPlaying={setQuizOn} /></Route>
          <Route path="/admin/*?"><Admin /></Route>
          <Route><Home /></Route>
        </Switch>
      </Suspense>
      {!fullScreen && <Nav />}
    </>
  )
}

export function App() {
  const toast = useToast()
  return (
    <StoreProvider>
      <div className="mx-auto min-h-dvh max-w-[480px]">
        <Screens />
        <div role="status" className="pointer-events-none fixed inset-x-5 top-[max(1rem,env(safe-area-inset-top))] z-30 mx-auto grid max-w-[440px] place-items-center">
          {toast && <p key={toast.id} className="pop rounded-full bg-aubergine px-5 py-3 text-center font-bold text-white shadow-lg dark:bg-white dark:text-aubergine">{toast.text}</p>}
        </div>
      </div>
    </StoreProvider>
  )
}
