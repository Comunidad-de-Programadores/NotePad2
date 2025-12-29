import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import es from './locales/es.json'
import en from './locales/en.json'

// Inicialización síncrona para evitar problemas con React 19
i18n.use(initReactI18next).init({
  resources: {
    es: { translation: es },
    en: { translation: en },
  },
  lng: 'es', // idioma por defecto
  fallbackLng: 'es',
  interpolation: {
    escapeValue: false,
  },
  // React 19 compatibility: Inicialización síncrona
  react: {
    useSuspense: false, // Deshabilitar Suspense para React 19
  },
})

export default i18n
