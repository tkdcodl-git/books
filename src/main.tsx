import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { Crash } from './components/Crash'
import { look, wear } from './lib/look'
import { startTilt } from './lib/tilt'
import './styles.css'

wear(look(), false)
startTilt()

createRoot(document.getElementById('root')!).render(<StrictMode><Crash><App /></Crash></StrictMode>)
