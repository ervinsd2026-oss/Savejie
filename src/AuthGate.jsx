import React, { useEffect, useState } from 'react'
import { Megaphone } from 'lucide-react'
import './auth.css'
import { EUROPEAN_COUNTRIES } from './countryTimeZones.js'

const SHARED_RETURN_KEY = 'savejie_shared_return'
function safeSharedReturnUrl(value){
 if(typeof value!=='string'||value.length>500)return null
 try{
  const url=new URL(value,window.location.origin)
  if(url.origin!==window.location.origin)return null
  const params=new URLSearchParams(url.search),push=params.get('push')
  if(push==='feed'||push==='story'){
   const key=push==='feed'?'post':'story',id=params.get(key)
   if(!id||! /^[a-zA-Z0-9_-]{1,120}$/.test(id))return null
   return url.pathname+'?'+new URLSearchParams({push,[key]:id}).toString()+url.hash
  }
  const section=params.get('section')
  const key=section==='recipes'?'recipe':section==='handmade'?'handmade':section==='practical-tips'?'tip':null
  if(!key)return null
  const id=params.get(key)
  if(!id||! /^[a-zA-Z0-9_-]{1,120}$/.test(id))return null
  return url.pathname+'?'+new URLSearchParams({section,[key]:id}).toString()+url.hash
 }catch{return null}
}
function getSharedReturnUrl(){
 const params=new URLSearchParams(window.location.search)
 const push=params.get('push')
 if(push==='feed'||push==='story'){
  const key=push==='feed'?'post':'story'
  const id=params.get(key)
  if(!id||! /^[a-zA-Z0-9_-]{1,120}$/.test(id))return null
  const clean=new URLSearchParams({push,[key]:id})
  return window.location.pathname+'?'+clean.toString()+window.location.hash
 }
 const section=params.get('section')
 const key=section==='recipes'?'recipe':section==='handmade'?'handmade':section==='practical-tips'?'tip':null
 if(!key)return null
 const id=params.get(key)
 if(!id||! /^[a-zA-Z0-9_-]{1,120}$/.test(id))return null
 const clean=new URLSearchParams({section,[key]:id})
 return window.location.pathname+'?'+clean.toString()+window.location.hash
}
function restoreSharedReturnUrl(){
 const target=getSharedReturnUrl()||safeSharedReturnUrl(window.sessionStorage.getItem(SHARED_RETURN_KEY))
 if(target)window.history.replaceState({},'',target)
 else window.history.replaceState({},'',window.location.pathname)
 window.sessionStorage.removeItem(SHARED_RETURN_KEY)
}

const PHONE_COUNTRY_CODES = [
['LV','+371'],['AL','+355'],['AD','+376'],['AT','+43'],['BY','+375'],['BE','+32'],['BA','+387'],['BG','+359'],['CZ','+420'],['DK','+45'],['FR','+33'],['GR','+30'],['HR','+385'],['EE','+372'],['IE','+353'],['IS','+354'],['IT','+39'],['CY','+357'],['XK','+383'],['LI','+423'],['LT','+370'],['LU','+352'],['MT','+356'],['MD','+373'],['MC','+377'],['NL','+31'],['NO','+47'],['PL','+48'],['PT','+351'],['RO','+40'],['SM','+378'],['RS','+381'],['SK','+421'],['SI','+386'],['FI','+358'],['ES','+34'],['CH','+41'],['TR','+90'],['UA','+380'],['HU','+36'],['GB','+44'],['DE','+49'],['SE','+46'],['ME','+382'],['MK','+389'],['RU','+7'],['VA','+39']
]

async function readApiResponse(response) {
  const raw = await response.text()
  let data
  try { data = raw ? JSON.parse(raw) : {} }
  catch {
    throw new Error(response.ok
      ? 'Serveris atgrieza nepareizu atbildi. Lūdzu, mēģini vēlreiz.'
      : `Servera kļūda (HTTP ${response.status}). API neatgrieza JSON atbildi.`)
  }
  if (!response.ok) {
    const error = new Error(data.error || `Pieprasījums neizdevās (HTTP ${response.status}).`)
    error.code = data.code
    throw error
  }
  return data
}

export default function AuthGate({ children }) {
  const t = value => value
  const [user,setUser]=useState(null)
  const [mode,setMode]=useState('login')
  const [resetMode,setResetMode]=useState(()=>new URLSearchParams(window.location.search).has('reset')?'confirm':'none')
  const [resetToken]=useState(()=>new URLSearchParams(window.location.search).get('reset')||'')
  const [resetPassword,setResetPassword]=useState('')
  const [resetPasswordConfirm,setResetPasswordConfirm]=useState('')
  const [notice,setNotice]=useState('')
  const [needsVerification,setNeedsVerification]=useState(false)
  const [loading,setLoading]=useState(true)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [showPassword,setShowPassword]=useState(false)
  const [showPasswordConfirm,setShowPasswordConfirm]=useState(false)
  const [phoneCountryCode,setPhoneCountryCode]=useState('+371')
  const [countryCode,setCountryCode]=useState('')
  const [form,setForm]=useState({firstName:'',lastName:'',username:'',email:'',emailConfirm:'',phoneNumber:'',password:'',passwordConfirm:'',gender:'',birthDay:'',birthMonth:'',birthYear:'',termsAccepted:false,privacyAccepted:false})

  useEffect(()=>{
    const params=new URLSearchParams(window.location.search)
    const verifyToken=params.get('verify')
    const verificationReturn=safeSharedReturnUrl(params.get('return'))
    const initialize=async()=>{
      const sharedDestination=getSharedReturnUrl()
      if(sharedDestination)window.sessionStorage.setItem(SHARED_RETURN_KEY,sharedDestination)
      else if(verificationReturn)window.sessionStorage.setItem(SHARED_RETURN_KEY,verificationReturn)
      if(verifyToken){
        try{
          const response=await fetch('/api/auth/verify-email',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json','accept':'application/json'},body:JSON.stringify({token:verifyToken})})
          const data=await readApiResponse(response)
          setMode('login')
          setNotice(data.message||'E-pasta adrese veiksmīgi apstiprināta. Tagad vari pieslēgties.')
        }catch(err){setError(err.message||'Neizdevās apstiprināt e-pastu.')}
        finally{
          params.delete('verify')
          const query=params.toString()
          window.history.replaceState({},'',window.location.pathname+(query?'?'+query:'')+window.location.hash)
        }
      }
      try{
        const response=await fetch('/api/auth/me',{credentials:'same-origin'})
        const data=await readApiResponse(response)
        setUser(data.user||null);if(data.user)window.sessionStorage.removeItem(SHARED_RETURN_KEY)
      }catch(err){setError(err.message || 'Neizdevās pieslēgties serverim. Mēģini vēlreiz.')}
      finally{setLoading(false)}
    }
    initialize()
  },[])

  // Keep every open device in sync with the server-side session/account state.
  useEffect(()=>{
    if(!user?.id)return
    let stopped=false
    let checking=false
    const validateSession=async()=>{
      if(stopped||checking||document.visibilityState==='hidden')return
      checking=true
      try{
        const response=await fetch('/api/auth/me',{credentials:'same-origin',cache:'no-store'})
        const data=await readApiResponse(response)
        if(stopped)return
        if(!data.user){
          setUser(null)
          setMode('login')
          setError('Šis konts vairs nav pieejams. Pieslēdzies ar citu kontu.')
        }
      }catch{
        // A temporary network error must not sign a user out locally.
      }finally{checking=false}
    }
    const interval=window.setInterval(validateSession,20000)
    const onFocus=()=>validateSession()
    const onVisibility=()=>{if(document.visibilityState==='visible')validateSession()}
    window.addEventListener('focus',onFocus)
    document.addEventListener('visibilitychange',onVisibility)
    return()=>{
      stopped=true
      window.clearInterval(interval)
      window.removeEventListener('focus',onFocus)
      document.removeEventListener('visibilitychange',onVisibility)
    }
  },[user?.id])

  const change=(key,value)=>setForm(v=>({...v,[key]:value}))
  const emailComparison = form.email.trim() && form.emailConfirm.trim()
    ? (form.email.trim().toLowerCase() === form.emailConfirm.trim().toLowerCase() ? 'match' : 'mismatch')
    : 'incomplete'
  const passwordComparison = form.password && form.passwordConfirm
    ? (form.password === form.passwordConfirm ? 'match' : 'mismatch')
    : 'incomplete'
  const submit=async e=>{
    e.preventDefault(); setBusy(true); setError(''); setNotice('')
    try{
      if(resetMode==='request'){
        const response=await fetch('/api/auth/password-reset-request',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json','accept':'application/json'},body:JSON.stringify({email:form.email})})
        const data=await readApiResponse(response); setNotice(data.message||'Ja šī e-pasta adrese ir reģistrēta, uz to tiks nosūtīta paroles atjaunošanas saite.')
      }else if(resetMode==='confirm'){
        if(resetPassword!==resetPasswordConfirm) throw new Error('Paroles nesakrīt.')
        const response=await fetch('/api/auth/password-reset-confirm',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json','accept':'application/json'},body:JSON.stringify({token:resetToken,password:resetPassword})})
        const data=await readApiResponse(response); setNotice(data.message||'Parole nomainīta.'); setResetMode('none'); setMode('login'); setResetPassword(''); setResetPasswordConfirm(''); window.history.replaceState({},'',window.location.pathname)
      }else{
        if(mode==='register'){
          if(form.email.trim().toLowerCase()!==form.emailConfirm.trim().toLowerCase()) throw new Error('E-pasta adreses nesakrīt.')
          if(form.password!==form.passwordConfirm) throw new Error('Paroles nesakrīt.')
          if(!form.gender || !form.birthDay || !form.birthMonth || !form.birthYear) throw new Error('Aizpildi dzimumu un dzimšanas datumu.')
          if(!countryCode) throw new Error('Izvēlies savu dzīvesvietas valsti.')
          if(!form.termsAccepted || !form.privacyAccepted) throw new Error('Lai turpinātu, jāpiekrīt Noteikumiem un Privātuma politikai.')
        }
        const response=await fetch(mode==='register'?'/api/auth/register':'/api/auth/login',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json','accept':'application/json'},body:JSON.stringify(mode==='register'?{...form,countryCode,phoneNumber:phoneCountryCode+form.phoneNumber,returnPath:getSharedReturnUrl()}:form)})
        const data=await readApiResponse(response)
        if(mode==='register' && data.verificationRequired){
          setMode('login')
          setNeedsVerification(false)
          setForm(v=>({...v,password:'',passwordConfirm:''}))
          setNotice(data.message||'Konts izveidots. Pārbaudi savu e-pastu un apstiprini adresi.')
        }else if(data.user){
          setNeedsVerification(false)
          // Restore a safe in-app destination when the visitor arrived through a shared recipe,
          // handmade idea or practical tip link. This also survives email verification on the same device.
          restoreSharedReturnUrl()
          setUser(data.user)
        }else throw new Error('Serveris neapstiprināja pieprasījumu. Mēģini vēlreiz.')
      }
    }catch(err){
      if(err.code==='EMAIL_NOT_VERIFIED')setNeedsVerification(true);if(err.code==='VERIFICATION_EMAIL_FAILED'){setMode('login');setNeedsVerification(true)}
      setError(err.message||'Radās kļūda.')
    }
    finally{setBusy(false)}
  }

  const resendVerification=async()=>{
    setBusy(true);setError('');setNotice('')
    try{
      const response=await fetch('/api/auth/resend-verification',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json','accept':'application/json'},body:JSON.stringify({email:form.email,password:form.password,returnPath:getSharedReturnUrl()})})
      const data=await readApiResponse(response)
      setNotice(data.message||'Nosūtījām jaunu apstiprinājuma saiti. Pārbaudi savu e-pastu.')
    }catch(err){setError(err.message||'Neizdevās nosūtīt apstiprinājuma e-pastu.')}
    finally{setBusy(false)}
  }

  if(loading) return <div className="auth-loading"><span className="auth-mark"><svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="savGoldAuth" x1="8" y1="8" x2="56" y2="58" gradientUnits="userSpaceOnUse"><stop stopColor="#FFE6A0"/><stop offset=".48" stopColor="#F6B94F"/><stop offset="1" stopColor="#C87925"/></linearGradient></defs><g fill="url(#savGoldAuth)"><circle cx="32" cy="16.5" r="7.2"/><circle cx="13.8" cy="24" r="5.6"/><circle cx="50.2" cy="24" r="5.6"/></g><path d="M17.8 49.5c.7-10.1 5.8-16 14.2-16s13.5 5.9 14.2 16c.1 1.8-1.3 3.2-3.1 3.2H20.9c-1.8 0-3.2-1.4-3.1-3.2Z" fill="url(#savGoldAuth)"/><path d="M5.2 47.7c.5-7.3 4-11.2 9.2-11.2 2.6 0 4.8 1.1 6.4 3.1M58.8 47.7c-.5-7.3-4-11.2-9.2-11.2-2.6 0-4.8 1.1-6.4 3.1" fill="none" stroke="url(#savGoldAuth)" strokeWidth="4.4" strokeLinecap="round"/><path d="M7.5 54.5c.1-2.2.3-4.2.7-5.9M56.5 54.5c-.1-2.2-.3-4.2-.7-5.9" fill="none" stroke="#E8A842" strokeWidth="2.4" strokeLinecap="round" opacity=".8"/></svg></span><p>{t('Savējie ielādējas…')}</p></div>
  if(user) return React.cloneElement(children, { user })

  return <main className="auth-screen">
    <div className="auth-backdrop" aria-hidden="true"/>
    <div className="auth-layout">
      <section className="auth-welcome">
        <div className="auth-brand auth-brand-large"><span className="auth-mark"><svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="savGoldAuth" x1="8" y1="8" x2="56" y2="58" gradientUnits="userSpaceOnUse"><stop stopColor="#FFE6A0"/><stop offset=".48" stopColor="#F6B94F"/><stop offset="1" stopColor="#C87925"/></linearGradient></defs><g fill="url(#savGoldAuth)"><circle cx="32" cy="16.5" r="7.2"/><circle cx="13.8" cy="24" r="5.6"/><circle cx="50.2" cy="24" r="5.6"/></g><path d="M17.8 49.5c.7-10.1 5.8-16 14.2-16s13.5 5.9 14.2 16c.1 1.8-1.3 3.2-3.1 3.2H20.9c-1.8 0-3.2-1.4-3.1-3.2Z" fill="url(#savGoldAuth)"/><path d="M5.2 47.7c.5-7.3 4-11.2 9.2-11.2 2.6 0 4.8 1.1 6.4 3.1M58.8 47.7c-.5-7.3-4-11.2-9.2-11.2-2.6 0-4.8 1.1-6.4 3.1" fill="none" stroke="url(#savGoldAuth)" strokeWidth="4.4" strokeLinecap="round"/><path d="M7.5 54.5c.1-2.2.3-4.2.7-5.9M56.5 54.5c-.1-2.2-.3-4.2-.7-5.9" fill="none" stroke="#E8A842" strokeWidth="2.4" strokeLinecap="round" opacity=".8"/></svg></span><span translate="no" className="notranslate">Savējie</span></div>
        <div className="auth-welcome-copy">
          <span className="auth-eyebrow">{t('TAVA PRIVĀTĀ KOPIENA')}</span>
          <h1>{t('Tavi cilvēki.')}<br/><em>{t('Tavi mirkļi.')}</em></h1>
          <p>{t('Vieta, kur satikt savējos, dalīties ikdienā un saglabāt mirkļus, kas patiešām ir svarīgi.')}</p>
          <div className="auth-secret-intro" aria-label="Savējo 24 stundu satura princips">
            <p className="auth-secret-line"><span aria-hidden="true">🤫</span> 24 stundas noslēpumiem. <em>Pēc tam — čššš!</em></p>
            <p className="auth-secret-words">Izstāsti. Padalies. Atklājies!</p>
          </div>
        </div>
        <div className="auth-collage" aria-label="Savējo kopā būšanas mirkļu fotogrāfiju kolāža">
          <div className="auth-photo auth-photo-main"><img src="https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=1000&auto=format&fit=crop" alt="Draugi kopā brīvā dabā"/><span>{t('kopā ir labāk')} <b>✦</b></span></div>
          <div className="auth-photo auth-photo-top"><img src="https://images.unsplash.com/photo-1528605248644-14dd04022da1?w=700&auto=format&fit=crop" alt="Draugi pie viena galda"/></div>
          <div className="auth-photo auth-photo-side"><img src="https://images.unsplash.com/photo-1511632765486-a01980e01a18?w=700&auto=format&fit=crop" alt="Draugi kopā smejas"/></div>
          <div className="auth-photo auth-photo-bottom"><img src="https://images.unsplash.com/photo-1539635278303-d4002c07eae3?auto=format&fit=crop&w=1200&q=85" alt="Kopīgs ceļojuma mirklis"/></div>
          <div className="auth-photo auth-photo-small"><img src="https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=500&auto=format&fit=crop" alt=""/></div>
          <div className="auth-collage-note"><span>✦</span> {t('Īsti cilvēki. Īsti mirkļi.')}</div>
        </div>
        <div className="auth-welcome-foot">{t('SAVI CILVĒKI. TAVA VIETA.')} <span>© 2026 SAVĒJIE</span></div>
      </section>
      <section className="auth-form-side">
        <div className="auth-card">
          <div className="auth-form-heading">
            <span className="auth-eyebrow">{t(resetMode==='request'?'KONTA ATJAUNOŠANA':resetMode==='confirm'?'JAUNA PAROLE':mode==='register'?'PIEVIENOJIES SAVĒJIEM':'PRIEKS TEVI REDZĒT')}</span>
            <h2>{t(resetMode==='request'?'Atjauno piekļuvi kontam.':resetMode==='confirm'?'Izveido jaunu paroli.':mode==='register'?'Izveido savu kontu.':'Esi atkal savējo lokā.')}</h2>
            <p className="auth-subtitle">{t(resetMode==='request'?'Ievadi reģistrēto e-pasta adresi, un nosūtīsim paroles atjaunošanas saiti.':resetMode==='confirm'?'Ievadi jauno paroli divas reizes. Saite ir derīga 30 minūtes.':mode==='register'?'Izveido kontu un esi tuvāk saviem cilvēkiem.':'Pieslēdzies, lai satiktu savus cilvēkus.')}</p>
          </div>
          <form onSubmit={submit}>
            {resetMode==='request' ? <>
              <label>{t('E-pasts')}<input type="email" value={form.email} onChange={e=>change('email',e.target.value)} placeholder="tavs@epasts.lv" autoComplete="email" required autoFocus/></label>
              <p className="auth-subtitle">Uz norādīto e-pastu nosūtīsim drošu, vienreiz izmantojamu saiti. Tā būs derīga 30 minūtes.</p>
            </> : resetMode==='confirm' ? <>
              <label>{t('Jaunā parole')}<input type="password" value={resetPassword} onChange={e=>setResetPassword(e.target.value)} placeholder="Vismaz 10 rakstzīmes" autoComplete="new-password" required minLength={10} maxLength={128}/></label>
              <label>{t('Atkārto jauno paroli')}<input type="password" value={resetPasswordConfirm} onChange={e=>setResetPasswordConfirm(e.target.value)} placeholder="Ievadi paroli vēlreiz" autoComplete="new-password" required minLength={10} maxLength={128}/></label>
            </> : <>
              <label>{t('E-pasts')}<input type="email" value={form.email} onChange={e=>change('email',e.target.value)} placeholder="tavs@epasts.lv" autoComplete="email" required/></label>
              {mode==='register'&&<label>{t('Apstiprini e-pastu')}<input type="email" value={form.emailConfirm} onChange={e=>change('emailConfirm',e.target.value)} placeholder="Ievadi e-pastu vēlreiz" autoComplete="off" required/>{emailComparison==='mismatch'&&<span className="auth-email-match auth-email-mismatch" role="alert">E-pasti nesakrīt</span>}{emailComparison==='match'&&<span className="auth-email-match auth-email-success" role="status">E-pasti sakrīt</span>}</label>}
              {mode==='register'&&<>
                <label>{t('Dzīvesvietas valsts')}<select className="auth-country-select" value={countryCode} onChange={e=>setCountryCode(e.target.value)} required><option value="">Izvēlies valsti…</option>{EUROPEAN_COUNTRIES.map(([code,name])=><option key={code} value={code}>{name}</option>)}</select></label>
                <label>{t('Mobilā tālruņa numurs')}<span className="auth-phone-wrap"><select className="auth-phone-country" aria-label="Valsts tālruņa kods" value={phoneCountryCode} onChange={e=>{setPhoneCountryCode(e.target.value);change('phoneNumber','')}} required>{PHONE_COUNTRY_CODES.map(([country,code])=><option key={country+code} value={code}>{country} {code}</option>)}</select><input type="tel" value={form.phoneNumber} onChange={e=>change('phoneNumber',e.target.value.replace(/[^0-9]/g,'').slice(0,15-phoneCountryCode.replace(/\D/g,'').length))} placeholder="Tālruņa numurs" autoComplete="tel-national" inputMode="numeric" required maxLength={15-phoneCountryCode.replace(/\D/g,'').length}/></span></label>
              </>}
              {mode==='register'&&<>
                <div className="auth-name-grid"><label>{t('Vārds')}<input value={form.firstName} onChange={e=>change('firstName',e.target.value)} placeholder={t('Tavs vārds')} autoComplete="given-name" required minLength={1} maxLength={24}/></label><label>{t('Uzvārds')}<input value={form.lastName} onChange={e=>change('lastName',e.target.value)} placeholder={t('Tavs uzvārds')} autoComplete="family-name" required minLength={1} maxLength={24}/></label></div>
                <label>{t('Lietotājvārds')}<input value={form.username} onChange={e=>change('username',e.target.value)} placeholder="piem. janis_123" autoComplete="username" required minLength={3} maxLength={24} pattern="[A-Za-z0-9_.]+"/></label>
              </>}
              <label>{t('Parole')}<span className="auth-password-wrap">
                <input type={showPassword?'text':'password'} value={form.password} onChange={e=>change('password',e.target.value)} placeholder="Vismaz 10 rakstzīmes" autoComplete={mode==='register'?'new-password':'current-password'} required minLength={10} maxLength={128}/>
                <button className="auth-password-toggle" type="button" onClick={()=>setShowPassword(v=>!v)} aria-label={showPassword?'Paslēpt paroli':'Parādīt paroli'} aria-pressed={showPassword} title={showPassword?'Paslēpt paroli':'Parādīt paroli'}>
                  {showPassword?<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8M9.9 5.2A10.8 10.8 0 0112 5c5.2 0 9 5.5 9 7a10.7 10.7 0 01-3 4.2M6.2 6.2C3.9 7.7 2 10.4 2 12c0 1.5 3.8 7 10 7 1.2 0 2.3-.2 3.3-.6" /></svg>:<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.8-7 10-7 10 7 10 7-3.8 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>}
                </button>
              </span></label>
              {mode==='register'&&<>
                <label>{t('Atkārto paroli')}<span className="auth-password-wrap">
                  <input type={showPasswordConfirm?'text':'password'} value={form.passwordConfirm} onChange={e=>change('passwordConfirm',e.target.value)} placeholder="Ievadi paroli vēlreiz" autoComplete="new-password" required minLength={10} maxLength={128}/>
                  <button className="auth-password-toggle" type="button" onClick={()=>setShowPasswordConfirm(v=>!v)} aria-label={showPasswordConfirm?'Paslēpt paroli':'Parādīt paroli'} aria-pressed={showPasswordConfirm} title={showPasswordConfirm?'Paslēpt paroli':'Parādīt paroli'}>
                    {showPasswordConfirm?<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8M9.9 5.2A10.8 10.8 0 0112 5c5.2 0 9 5.5 9 7a10.7 10.7 0 01-3 4.2M6.2 6.2C3.9 7.7 2 10.4 2 12c0 1.5 3.8 7 10 7 1.2 0 2.3-.2 3.3-.6"/></svg>:<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.8-7 10-7 10 7 10 7-3.8 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>}
                  </button>
                </span>{passwordComparison==='mismatch'&&<span className="auth-email-match auth-email-mismatch" role="alert">Paroles nesakrīt</span>}{passwordComparison==='match'&&<span className="auth-email-match auth-email-success" role="status">Paroles sakrīt</span>}</label>
                <div className="auth-register-group"><span className="auth-register-label">{t('Dzimums')}</span><div className="auth-gender-options"><label><input type="radio" name="gender" value="male" checked={form.gender==='male'} onChange={e=>change('gender',e.target.value)}/><span>Vīrietis</span></label><label><input type="radio" name="gender" value="female" checked={form.gender==='female'} onChange={e=>change('gender',e.target.value)}/><span>Sieviete</span></label></div></div>
                <div className="auth-register-group"><span className="auth-register-label">{t('Dzimšanas datums')}</span><div className="auth-birth-grid"><select aria-label="Diena" value={form.birthDay} onChange={e=>change('birthDay',e.target.value)} required><option value="">Diena</option>{Array.from({length:31},(_,i)=><option key={i+1} value={String(i+1).padStart(2,'0')}>{i+1}</option>)}</select><select aria-label="Mēnesis" value={form.birthMonth} onChange={e=>change('birthMonth',e.target.value)} required><option value="">Mēnesis</option>{['Janvāris','Februāris','Marts','Aprīlis','Maijs','Jūnijs','Jūlijs','Augusts','Septembris','Oktobris','Novembris','Decembris'].map((m,i)=><option key={m} value={String(i+1).padStart(2,'0')}>{m}</option>)}</select><select aria-label="Gads" value={form.birthYear} onChange={e=>change('birthYear',e.target.value)} required><option value="">Gads</option>{Array.from({length:100},(_,i)=>new Date().getFullYear()-10-i).map(y=><option key={y} value={y}>{y}</option>)}</select></div></div>
                <div className="auth-consents"><label><input type="checkbox" checked={form.termsAccepted} onChange={e=>change('termsAccepted',e.target.checked)}/><span>Piekrītu <a href="/noteikumi">Lietošanas noteikumiem</a>.</span></label><label><input type="checkbox" checked={form.privacyAccepted} onChange={e=>change('privacyAccepted',e.target.checked)}/><span>Piekrītu <a href="/noteikumi#privatums">Privātuma politikai</a>.</span></label></div>
              </>}
            </>}
            {notice&&<div className="auth-notice" role="status">{notice}</div>}
            {error&&<div className="auth-error" role="alert">{error}</div>}
            <button className="auth-submit" disabled={busy || (resetMode==='none' && mode==='register' && (emailComparison!=='match' || passwordComparison!=='match'))}>{busy?t('Lūdzu, uzgaidi…'):resetMode==='request'?'Nosūtīt atjaunošanas saiti':resetMode==='confirm'?'Saglabāt jauno paroli':t(mode==='register'?'Izveidot kontu':'Pieslēgties')}</button>
          </form>
          {needsVerification && mode==='login' && resetMode==='none' && <div className="auth-verification-resend"><p>Šī e-pasta adrese vēl nav apstiprināta.</p><button type="button" disabled={busy || !form.email || !form.password} onClick={resendVerification}>{busy?'Nosūtām…':'Nosūtīt apstiprinājuma e-pastu vēlreiz'}</button></div>}
          {resetMode==='none' ? <>
            <div className="auth-switch">{t(mode==='register'?'Jau esi reģistrējies?':'Vēl nav konta?')} <button onClick={()=>{setMode(mode==='register'?'login':'register');setError('');setNotice('')}}>{t(mode==='register'?'Pieslēgties':'Izveidot kontu')}</button></div>
            <div className="auth-advertise-link"><span>Vēlies reklamēt savu uzņēmumu?</span><a href="/reklama"><Megaphone size={15}/> Reklāma</a></div>
            {mode==='login'&&<div className="auth-forgot"><button type="button" onClick={()=>{setResetMode('request');setError('');setNotice('')}}>Aizmirsu paroli?</button></div>}
          </> : <div className="auth-switch"><button type="button" onClick={()=>{setResetMode('none');setError('');setNotice('');if(resetMode==='confirm')window.history.replaceState({},'',window.location.pathname)}}>Atgriezties pie pieslēgšanās</button></div>}
          <div className="auth-foot">{t('Tavi cilvēki. Tavi mirkļi.')}</div>
          <nav className="auth-info-links" aria-label="Informācija"><a href="/noteikumi">Noteikumi</a><a href="/palidziba">Palīdzība</a><a href="/izstradatajiem">Izstrādātājiem</a><a href="/par-mums">Par mums</a></nav>
        </div>
      </section>
    </div>
  </main>
}
