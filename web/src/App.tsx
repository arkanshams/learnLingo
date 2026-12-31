import { useEffect } from 'react'
import { Route, Switch, useLocation } from 'wouter'
import { Nav } from './components/Nav.tsx'
import { useToast } from './lib/toast.ts'
import { Home } from './pages/Home.tsx'
import { Practice } from './pages/Practice.tsx'
import { Run } from './pages/Run.tsx'
import { MascotSheet, Soon } from './pages/Soon.tsx'
import { StoreProvider } from './store.tsx'

export function App() {
  const [path] = useLocation()
  const toast = useToast()
  useEffect(() => { void scrollTo(0, 0) }, [path])
  return (
    <StoreProvider>
      <div className="mx-auto min-h-dvh max-w-[480px] overflow-x-clip">
        <Switch>
          <Route path="/"><Home /></Route>
          <Route path="/words"><Soon title="کلمات" /></Route>
          <Route path="/quiz"><Soon title="آزمون" /></Route>
          <Route path="/practice"><Practice /></Route>
          <Route path="/practice/:id">{({ id }) => <Run key={id} sessionId={id === 'today' ? null : id} />}</Route>
          {import.meta.env.DEV && <Route path="/mascot"><MascotSheet /></Route>}
          <Route><Home /></Route>
        </Switch>
        {!/^\/practice\/./.test(path) && <Nav />}
        <div role="status" className="pointer-events-none fixed inset-x-5 top-[max(1rem,env(safe-area-inset-top))] z-30 mx-auto grid max-w-[440px] place-items-center">
          {toast && <p key={toast.id} className="pop rounded-full bg-aubergine px-5 py-3 text-center font-bold text-white shadow-lg dark:bg-white dark:text-aubergine">{toast.text}</p>}
        </div>
      </div>
    </StoreProvider>
  )
}
