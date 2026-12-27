import React from 'react'
import { createRoot } from 'react-dom/client'
import SocialApp from './SocialApp'
import AuthGate from './AuthGate'
import InfoPage from './InfoPage'
import './style.css'

const infoRoutes={'/noteikumi':'noteikumi','/palidziba':'palidziba','/izstradatajiem':'izstradatajiem','/par-mums':'par'}
const infoPage=infoRoutes[window.location.pathname.replace(/\\/$/,'')]

createRoot(document.getElementById('root')).render(<React.StrictMode>{infoPage?<InfoPage page={infoPage}/>:<AuthGate><SocialApp /></AuthGate>}</React.StrictMode>)
