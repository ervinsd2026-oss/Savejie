import React, { useEffect, useState } from 'react'
import './auth.css'

async function readApiResponse(response) {
  const raw = await response.text()
  let data
  try { data = raw ? JSON.parse(raw) : {} }
  catch {
    throw new Error(response.ok
      ? 'Serveris atgrieza nepareizu atbildi. Lūdzu, mēģini vēlreiz.'
      : `Servera kļūda (HTTP ${response.status}). API neatgrieza JSON atbildi.`)
  }
  if (!response.ok) throw new Error(data.error || `Pieprasījums neizdevās (HTTP ${response.status}).`)
  return data
}

export default function AuthGate({ children }) {
  const [user,setUser]=useState(null)
  const [mode,setMode]=useState('login')
  const [loading,setLoading]=useState(true)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [showPassword,setShowPassword]=useState(false)
  const [form,setForm]=useState({displayName:'',username:'',email:'',password:''})

  useEffect(()=>{
    fetch('/api/auth/me',{credentials:'same-origin'})
      .then(readApiResponse).then(data=>setUser(data.user||null))
      .catch(err=>setError(err.message || 'Neizdevās pieslēgties serverim. Mēģini vēlreiz.'))
      .finally(()=>setLoading(false))
  },[])

  const change=(key,value)=>setForm(v=>({...v,[key]:value}))
  const submit=async e=>{
    e.preventDefault(); setBusy(true); setError('')
    try{
      const response=await fetch(mode==='register'?'/api/auth/register':'/api/auth/login',{
        method:'POST',credentials:'same-origin',headers:{'content-type':'application/json','accept':'application/json'},
        body:JSON.stringify(form)
      })
      const data=await readApiResponse(response)
      if(!data.user) throw new Error('Serveris neapstiprināja konta izveidi. Mēģini vēlreiz.')
      setUser(data.user)
    }catch(err){setError(err.message||'Radās kļūda.')}
    finally{setBusy(false)}
  }

  if(loading) return <div className="auth-loading"><span className="auth-mark">S</span><p>Savējie ielādējas…</p></div>
  if(user) return <><div className="auth-session-bar"><span>Pieslēdzies kā <b>{user.display_name || user.username}</b></span><button onClick={async()=>{try{await fetch('/api/auth/logout',{method:'POST',credentials:'same-origin'});setUser(null);setForm({displayName:'',username:'',email:'',password:''})}catch{setError('Neizdevās iziet no konta.')}}}>Iziet</button></div>{React.cloneElement(children, { user })}</>

  return <main className="auth-screen">
    <div className="auth-backdrop" aria-hidden="true"/>
    <div className="auth-layout">
      <section className="auth-welcome">
        <div className="auth-brand auth-brand-large"><span className="auth-mark">S</span><span>Savējie</span></div>
        <div className="auth-welcome-copy">
          <span className="auth-eyebrow">TAVA PRIVĀTĀ KOPIENA</span>
          <h1>Tavi cilvēki.<br/><em>Tavi mirkļi.</em></h1>
          <p>Vieta, kur satikt savējos, dalīties ikdienā un saglabāt mirkļus, kas patiešām ir svarīgi.</p>
        </div>
        <div className="auth-collage" aria-label="Savējo kopā būšanas mirkļu fotogrāfiju kolāža">
          <div className="auth-photo auth-photo-main"><img src="https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=1000&auto=format&fit=crop" alt="Draugi kopā brīvā dabā"/><span>kopā ir labāk <b>✦</b></span></div>
          <div className="auth-photo auth-photo-top"><img src="https://images.unsplash.com/photo-1528605248644-14dd04022da1?w=700&auto=format&fit=crop" alt="Draugi pie viena galda"/></div>
          <div className="auth-photo auth-photo-side"><img src="https://images.unsplash.com/photo-1511632765486-a01980e01a18?w=700&auto=format&fit=crop" alt="Draugi kopā smejas"/></div>
          <div className="auth-photo auth-photo-bottom"><img src="https://images.unsplash.com/photo-1473116763249-2ffaa01cf1c8?w=700&auto=format&fit=crop" alt="Kopīgs ceļojuma mirklis"/></div>
          <div className="auth-photo auth-photo-small"><img src="https://images.unsplash.com/photo-1511988617509-a57c8a288659?w=500&auto=format&fit=crop" alt=""/></div>
          <div className="auth-collage-note"><span>✦</span> Īsti cilvēki. Īsti mirkļi.</div>
        </div>
        <div className="auth-welcome-foot">SAVI CILVĒKI. TAVA VIETA. <span>© 2026 SAVĒJIE</span></div>
      </section>
      <section className="auth-form-side">
        <div className="auth-card">
          <div className="auth-form-heading">
            <span className="auth-eyebrow">{mode==='register'?'PIEVIENOJIES SAVĒJIEM':'PRIEKS TEVI REDZĒT'}</span>
            <h2>{mode==='register'?'Izveido savu kontu.':'Esi atkal savējo lokā.'}</h2>
            <p className="auth-subtitle">{mode==='register'?'Izveido kontu un esi tuvāk saviem cilvēkiem.':'Pieslēdzies, lai satiktu savus cilvēkus.'}</p>
          </div>
          <form onSubmit={submit}>
            {mode==='register'&&<>
              <label>Vārds un uzvārds<input value={form.displayName} onChange={e=>change('displayName',e.target.value)} placeholder="Tavs vārds" autoComplete="name" required minLength={2} maxLength={48}/></label>
              <label>Lietotājvārds<input value={form.username} onChange={e=>change('username',e.target.value)} placeholder="piem. janis_123" autoComplete="username" required minLength={3} maxLength={24} pattern="[A-Za-z0-9_.]+"/></label>
            </>}
            <label>E-pasts<input type="email" value={form.email} onChange={e=>change('email',e.target.value)} placeholder="tavs@epasts.lv" autoComplete="email" required/></label>
            <label>Parole
              <span className="auth-password-wrap">
                <input type={showPassword?'text':'password'} value={form.password} onChange={e=>change('password',e.target.value)} placeholder="Vismaz 10 rakstzīmes" autoComplete={mode==='register'?'new-password':'current-password'} required minLength={10} maxLength={128}/>
                <button className="auth-password-toggle" type="button" onClick={()=>setShowPassword(v=>!v)} aria-label={showPassword?'Paslēpt paroli':'Parādīt paroli'} aria-pressed={showPassword} title={showPassword?'Paslēpt paroli':'Parādīt paroli'}>
                  {showPassword
                    ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8M9.9 5.2A10.8 10.8 0 0112 5c5.2 0 9 5.5 9 7a10.7 10.7 0 01-3 4.2M6.2 6.2C3.9 7.7 2 10.4 2 12c0 1.5 3.8 7 10 7 1.2 0 2.3-.2 3.3-.6" /></svg>
                    : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.8-7 10-7 10 7 10 7-3.8 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>}
                </button>
              </span>
            </label>
            {error&&<div className="auth-error" role="alert">{error}</div>}
            <button className="auth-submit" disabled={busy}>{busy?'Lūdzu, uzgaidi…':mode==='register'?'Izveidot kontu':'Pieslēgties'}</button>
          </form>
          <div className="auth-switch">{mode==='register'?'Jau esi reģistrējies?':'Vēl nav konta?'} <button onClick={()=>{setMode(mode==='register'?'login':'register');setError('')}}>{mode==='register'?'Pieslēgties':'Izveidot kontu'}</button></div>
          <div className="auth-foot">Tavi cilvēki. Tavi mirkļi.</div>
        </div>
      </section>
    </div>
  </main>
}
