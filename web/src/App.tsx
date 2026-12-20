import { BrowserRouter, Route, Routes } from 'react-router-dom'
import HealthProvider from './components/HealthProvider'
import TopBar from './components/TopBar'
import Learn from './pages/Learn'
import Lesson from './pages/Lesson'
import NotFound from './pages/NotFound'
import Problems from './pages/Problems'
import Progress from './pages/Progress'
import Workspace from './pages/Workspace'

export default function App() {
  return (
    <BrowserRouter>
      <HealthProvider>
        <div className="flex min-h-screen flex-col">
          <TopBar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<Learn />} />
              <Route path="/lessons/:id" element={<Lesson />} />
              <Route path="/problems" element={<Problems />} />
              <Route path="/problems/:id" element={<Workspace />} />
              <Route path="/progress" element={<Progress />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </main>
        </div>
      </HealthProvider>
    </BrowserRouter>
  )
}
