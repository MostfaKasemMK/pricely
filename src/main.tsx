import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { applyBrand } from './brand'
import './fonts.css'
import './index.css'

applyBrand()

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
