import React from 'react'
import { createRoot } from 'react-dom/client'
import SocialApp from './SocialApp'
import AuthGate from './AuthGate'
import './style.css'

createRoot(document.getElementById('root')).render(<React.StrictMode><AuthGate><SocialApp /></AuthGate></React.StrictMode>)
