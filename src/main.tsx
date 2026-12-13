import '@fontsource-variable/plus-jakarta-sans'
import '@fontsource-variable/plus-jakarta-sans/wght-italic.css'
import '@mantine/core/styles.css'
import './index.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { AppProviders } from './AppProviders.tsx'
import { FramedNotice } from './components/FramedNotice.tsx'
import { isFramed } from './lib/framing.ts'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProviders>{isFramed() ? <FramedNotice /> : <App />}</AppProviders>
  </StrictMode>,
)
