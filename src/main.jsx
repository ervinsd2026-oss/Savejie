import React from 'react'
import { createRoot } from 'react-dom/client'
import SocialApp from './SocialApp'
import AuthGate from './AuthGate'
import InfoPage from './InfoPage'
import Ads from './Ads'
import './style.css'
import './card-ui.css'
import './savjie-theme-preview.css'

// Disable Pinterest's automatic hover-save badge on every site image.
if (typeof document !== 'undefined') {
  document.documentElement.setAttribute('data-pin-nopin', 'true')
  const markImages = (root) => {
    if (root?.matches?.('img')) root.setAttribute('data-pin-nopin', 'true')
    root?.querySelectorAll?.('img').forEach(image => image.setAttribute('data-pin-nopin', 'true'))
  }
  markImages(document)
  const pinterestImageObserver = new MutationObserver(records => {
    records.forEach(record => record.addedNodes.forEach(node => {
      if (node.nodeType === 1) markImages(node)
    }))
  })
  pinterestImageObserver.observe(document.documentElement, { childList: true, subtree: true })
}

if ('serviceWorker' in navigator) window.addEventListener('load',()=>navigator.serviceWorker.register('/service-worker.js').catch(error=>console.error('Savējie service worker:',error)))

const infoRoutes={'/noteikumi':'noteikumi','/notikumi':'notikumi','/palidziba':'palidziba','/izstradatajiem':'izstradatajiem','/par-mums':'par'}
const infoPath=window.location.pathname.split('/').filter(Boolean).join('/')
const infoPage=infoRoutes['/'+infoPath]

createRoot(document.getElementById('root')).render(<React.StrictMode>{window.location.pathname.split('/').filter(Boolean).join('/')==='reklama'?<Ads guest/>:infoPage?<InfoPage page={infoPage}/>:<AuthGate><SocialApp /></AuthGate>}</React.StrictMode>)
