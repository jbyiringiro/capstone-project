import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import { assistFirstInstall } from './service-worker/fill-precache.js'
import './styles.css'

// Before registerSW.js registers the worker on load: on a first visit the page helps fill the offline cache.
assistFirstInstall()

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
