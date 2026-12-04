import { createBrowserRouter, RouterProvider, Navigate, Outlet, useLocation } from 'react-router-dom'
import FluidCapsuleNavbar from './components/site/FluidCapsuleNavbar'
import TourChrome from './components/site/TourChrome'
import TourExperience from './components/site/TourExperience'
import './styles/motion.css'
import './styles/light.css'
import './styles/window-layout.css'

function AppLayout() {
  const { pathname } = useLocation()
  return <>
    <a className="skip-link" href="#main-content">Skip to content</a><TourChrome /><FluidCapsuleNavbar /><TourExperience />
    <div key={pathname} className="route-frame"><Outlet /></div>
  </>
}

const router = createBrowserRouter([
  { Component: AppLayout, children: [
    { path: '/', lazy: async () => ({ Component: (await import('./pages/Home')).default }) },
    { path: '/amenities', lazy: async () => ({ Component: (await import('./pages/Amenities')).default }) },
    { path: '/location', lazy: async () => ({ Component: (await import('./pages/Location')).default }) },
    { path: '/window-view', lazy: async () => ({ Component: (await import('./pages/PlanWindowView')).default }) },
    { path: '/360-view', lazy: async () => ({ Component: (await import('./pages/WindowView')).default }) },
    { path: '/plan', lazy: async () => ({ Component: (await import('./pages/Plan')).default }) },
    { path: '*', element: <Navigate to="/" replace /> },
  ] },
])

export default function App() {
  return <RouterProvider router={router} />
}
