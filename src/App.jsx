import { Route, Routes, useParams } from 'react-router-dom'

import Shell from './layout/Shell.jsx'
import Dashboard from './pages/Dashboard.jsx'
import ScenarioPage from './pages/ScenarioPage.jsx'
import NotFound from './pages/NotFound.jsx'

// Remount the workspace when switching scenarios so no state leaks between them.
function ScenarioRoute() {
  const { id } = useParams()
  return <ScenarioPage key={id} />
}

export default function App() {
  return (
    <Shell>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/scenarios/:id" element={<ScenarioRoute />} />
        <Route path="/scenarios/:id/:tab" element={<ScenarioRoute />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Shell>
  )
}
