import React, { useEffect, useState } from 'react'
import './auth.css'

export default function AuthGate({ children }) {
  const [user,setUser]=useState(null)
  const [mode,setMode]=useState('login')
  const [loading,setLoading]=useState(true)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [form,setForm]=useState({displayName:'',username:'',email:'',password:''})

  useEffect(()=>{
    fetch('/api/auth/me',{credentials:'same-origin'})
      .then(r=>r.json()).then(data=>setUser(data.user||null))
      .catch(()=>setError('Neizdevās pieslēgties serverim. Mēģini vēlreiz.'))
      .finally(()=>setLoading(false))
  },[])

  const change=(key,value)=>setForm(v=>({...v,[key]:value}))
  const submit=async e=>{
    e.preventDefault(); setBusy(true); setError('')
    try{
      const response=await fetch(mode==='register'?'/api/auth/register':'/api/auth/login',{
        method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},
        body:JSON.stringify(form)
      })
      const data=await response.json()
      if(!response.ok) throw new Error(data.error||'Neizdevās pieteikties.')
      setUser(data.user)
    }catch(err){setError(err.message||'Radās kļūda.')}
    finally{setBusy(false)}
  }

  if(loading) return <div className="auth-loading"><span className="auth-mark">S</span><p>Savējie ielādējas…</p></div>
  if(user) return <><div className="auth-session-bar"><span>Pieslēdzies kā <b>{user.display_name || user.username}</b></span><button onClick={async()=>{await fetch('/api/auth/logout',{method:'POST',credentials:'same-origin'});setUser(null);setForm({displayName:'',username:'',email:'',password:''})}}>Iziet</button></div>{children}</>

  return <main className="auth-screen">
    <section className="auth-card">
      <div className="auth-brand"><span className="auth-mark">S</span><span>Savējie</span></div>
      <span className="auth-eyebrow">TAVA PRIVĀTĀ KOPIENA</span>
      <h1>{mode==='register'?'Pievienojies savējiem.':'Prieks tevi redzēt.'}</h1>
      <p className="auth-subtitle">{mode==='register'?'Izveido kontu un esi tuvāk saviem cilvēkiem.':'Pieslēdzies, lai satiktu savus cilvēkus.'}</p>
      <form onSubmit={submit}>
        {mode==='register'&&<>
          <label>Vārds un uzvārds<input value={form.displayName} onChange={e=>change('displayName',e.target.value)} placeholder="Tavs vārds" autoComplete="name" required minLength={2} maxLength={48}/></label>
          <label>Lietotājvārds<input value={form.username} onChange={e=>change('username',e.target.value)} placeholder="piem. janis_123" autoComplete="username" required minLength={3} maxLength={24} pattern="[A-Za-z0-9_.]+"/></label>
        </>}
        <label>E-pasts<input type="email" value={form.email} onChange={e=>change('email',e.target.value)} placeholder="tavs@epasts.lv" autoComplete="email" required/></label>
        <label>Parole<input type="password" value={form.password} onChange={e=>change('password',e.target.value)} placeholder="Vismaz 10 rakstzīmes" autoComplete={mode==='register'?'new-password':'current-password'} required minLength={10} maxLength={128}/></label>
        {error&&<div className="auth-error" role="alert">{error}</div>}
        <button className="auth-submit" disabled={busy}>{busy?'Lūdzu, uzgaidi…':mode==='register'?'Izveidot kontu':'Pieslēgties'}</button>
      </form>
      <div className="auth-switch">{mode==='register'?'Jau esi reģistrējies?':'Vēl nav konta?'} <button onClick={()=>{setMode(mode==='register'?'login':'register');setError('')}}>{mode==='register'?'Pieslēgties':'Izveidot kontu'}</button></div>
      <div className="auth-foot">Tavi cilvēki. Tavi mirkļi.</div>
    </section>
  </main>
}
