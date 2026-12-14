import { BrowserRouter, Link, Route, Routes } from 'react-router-dom'
import { Footer, Nav } from './components/Chrome'
import Landing from './pages/Landing'
import Lab from './pages/Lab'

function NotFound() {
  return (
    <div className="notfound wrap" id="main">
      <h1>404</h1>
      <p>This page has no first, second or third order. It just isn't here.</p>
      <Link to="/" className="btn btn-line btn-sm" style={{ justifySelf: 'center' }}>Back to the overview</Link>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <a className="skip" href="#main">Skip to content</a>
      <Nav />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/lab" element={<Lab />} />
        <Route path="/dashboard" element={<Lab />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <Footer />
    </BrowserRouter>
  )
}
