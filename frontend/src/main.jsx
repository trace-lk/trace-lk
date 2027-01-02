import { removeLegacyTokens } from './services/session';
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './assets/brand/tokens/trace-brand-tokens.css'
import './styles/trace-theme.css'
import traceIcon from './assets/brand/assets/logos/svg/trace-hologram.svg'
import App from './routes/AppRoutes.jsx'

try { removeLegacyTokens(window.localStorage); } catch { /* Storage disabled by browser. */ }

const faviconLink = document.querySelector('link[rel="icon"]')
if (faviconLink) {
  faviconLink.href = traceIcon
}

// Load non-critical external icon/glyph stylesheets asynchronously so they never block FCP/LCP
const DEFERRED_STYLESHEETS = [
  'https://fonts.googleapis.com/css2?family=Noto+Sans+Sinhala:wght@500;600;700&display=swap',
  'https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=swap',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css',
]

const loadDeferredStylesheets = () => {
  for (const href of DEFERRED_STYLESHEETS) {
    if (document.querySelector(`link[rel="stylesheet"][href="${href}"]`)) continue
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = href
    document.head.appendChild(link)
  }
}

if (typeof window !== 'undefined') {
  setTimeout(loadDeferredStylesheets, 0)
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
