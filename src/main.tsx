import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { Crash } from './components/Crash'
import { startTilt } from './lib/tilt'
import './styles.css'

startTilt()

createRoot(document.getElementById('root')!).render(<StrictMode><Crash><App /></Crash></StrictMode>)
