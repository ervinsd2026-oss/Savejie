import React from 'react'
import { createRoot } from 'react-dom/client'
import SocialApp from './SocialApp'
import AuthGate from './AuthGate'
import { LanguageProvider } from './LanguageContext.jsx'
import './style.css'

createRoot(document.getElementById('root')).render(<React.StrictMode><LanguageProvider><AuthGate><SocialApp /></AuthGate></LanguageProvider></React.StrictMode>)
