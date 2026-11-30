import React from 'react'
import ReactDOM from 'react-dom/client'
import AgentCostCalculator from './AgentCostCalculator.jsx'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AgentCostCalculator />
  </React.StrictMode>,
)

// Register service worker (PWA)
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
