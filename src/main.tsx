import './polyfills'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import './detect-theme.css'
import { version } from '../package.json'
import { initializeAppUpdates } from './services/appMaintenance'
import { installExitGuard } from './utils/installExitGuard'

// Version comes from package.json - only run `npm version patch/minor/major`
console.log(`%c🚀 DetectorApp v${version}`, 'background: #4CAF50; color: white; padding: 4px 8px; border-radius: 4px; font-weight: bold;')

// Ask browsers that support the Storage API to keep Detect's local data and caches
// persistent where possible. This is especially useful for installed iOS PWAs.
if (navigator.storage?.persist) {
  void navigator.storage.persist().catch(() => {
    // Persistence is an optimisation only; Detect must keep working if denied.
  })
}

initializeAppUpdates()

installExitGuard()

// Stijlpagina voor de vormgever: detectapp.nl/?stijl (geen kaart, verandert niets aan instellingen).
if (new URLSearchParams(location.search).has('sitemap')) {
  // Sitemap voor de vormgever: detectapp.nl/?sitemap
  void import('./components/UI/SitemapPagina').then(({ SitemapPagina }) => {
    ReactDOM.createRoot(document.getElementById('root')!).render(<SitemapPagina />)
  })
} else if (new URLSearchParams(location.search).has('stijl')) {
  void import('./components/UI/StijlPagina').then(({ StijlPagina }) => {
    ReactDOM.createRoot(document.getElementById('root')!).render(<StijlPagina />)
  })
} else {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <App />
  )
}
