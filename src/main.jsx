import React from 'react'
import { createRoot } from 'react-dom/client'
import SocialApp from './SocialApp'
import AuthGate from './AuthGate'
import InfoPage from './InfoPage'
import Ads from './Ads'
import './style.css'
import './card-ui.css'

if ('serviceWorker' in navigator) window.addEventListener('load',()=>navigator.serviceWorker.register('/service-worker.js').catch(error=>console.error('Savējie service worker:',error)))

const infoRoutes={'/noteikumi':'noteikumi','/notikumi':'notikumi','/palidziba':'palidziba','/izstradatajiem':'izstradatajiem','/par-mums':'par'}
const infoPath=window.location.pathname.split('/').filter(Boolean).join('/')
const infoPage=infoRoutes['/'+infoPath]

createRoot(document.getElementById('root')).render(<React.StrictMode>{window.location.pathname.split('/').filter(Boolean).join('/')==='reklama'?<Ads guest/>:infoPage?<InfoPage page={infoPage}/>:<AuthGate><SocialApp /></AuthGate>}</React.StrictMode>)
