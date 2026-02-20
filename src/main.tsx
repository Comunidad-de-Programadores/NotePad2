import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import 'tippy.js/dist/tippy.css'
import './index.css'
import './styles/text-formatting.css'
import './i18n/config'

console.log('React App Mounting...');

ReactDOM.createRoot(document.getElementById('root')!).render(
  <App />
)

// HU-033: Register service worker for PWA
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then((registration) => {
        console.log('SW registered:', registration)
      })
      .catch((error) => {
        console.log('SW registration failed:', error)
      })
  })
}
