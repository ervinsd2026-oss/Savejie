import React, { useEffect, useState } from 'react'
import { Home, UserRound, Users, MessageCircle, Bell, Search, Plus, Heart, MessageSquare, Send, Image, Settings, LogOut, X, Camera, Pencil, Menu } from 'lucide-react'
import './social.css'

async function api(url, options = {}) {
  const response = await fetch(url, { credentials: 'same-origin', ...options, headers: { accept: 'application/json', ...(options.body ? { 'content-type': 'application/json' } : {}), ...options.headers } })
  const raw = await response.text()
  let data
  try { data = raw ? JSON.parse(raw) : {} } catch { throw new Error('Serveris atgrieza nepareizu atbildi.') }
  if (!response.ok) throw new Error(data.error || 'Pieprasījums neizdevās.')
  return data
}
const initials = name => (name || '?').trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase()
function Avatar({user,size=44}) { return <span className="sj-avatar" style={{width:size,height:size}}>{user?.avatar_url ? <img src={user.avatar_url} alt="" /> : initials(user?.display_name || user?.username)}</span> }
function dateLabel(value) { const d = new Date(value); return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('lv-LV',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}) }
export default function SocialApp({ user: initialUser }) {
 const [user,setUser]=useState(initialUser)
 const [posts,setPosts]=useState([])
 const [stats,setStats]=useState({posts:0,friends:0,groups:0})
 const [draft,setDraft]=useState('')
 const [loading,setLoading]=useState(true)
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState('')
 const [notice,setNotice]=useState('')
 const [editing,setEditing]=useState(false)
 const [profile,setProfile]=useState({displayName:initialUser?.display_name||'',bio:initialUser?.bio||'',avatarUrl:initialUser?.avatar_url||''})
 const [active,setActive]=useState('home')
 const [mobileMenu,setMobileMenu]=useState(false)
 const [liked,setLiked]=useState([])
 const [search,setSearch]=useState('')
 useEffect(()=>{ Promise.all([api('/api/profile'),api('/api/posts')]).then(([p,f])=>{setUser(p.user);setProfile({displayName:p.user.display_name||'',bio:p.user.bio||'',avatarUrl:p.user.avatar_url||''});setPosts(f.posts||[]);setStats(f.stats||{posts:0,friends:0,groups:0}) }).catch(e=>setError(e.message)).finally(()=>setLoading(false)) },[])
 const publish=async e=>{e.preventDefault();if(!draft.trim()||busy)return;setBusy(true);setError('');try{const data=await api('/api/posts',{method:'POST',body:JSON.stringify({body:draft})});setPosts(v=>[data.post,...v]);setStats(v=>({...v,posts:v.posts+1}));setDraft('');setNotice('Ieraksts publicēts!')}catch(e){setError(e.message)}finally{setBusy(false)}}
 const saveProfile=async e=>{e.preventDefault();setBusy(true);setError('');try{const data=await api('/api/profile',{method:'PUT',body:JSON.stringify(profile)});setUser(data.user);setProfile({displayName:data.user.display_name,bio:data.user.bio||'',avatarUrl:data.user.avatar_url||''});setEditing(false);setNotice('Profils saglabāts!')}catch(e){setError(e.message)}finally{setBusy(false)}}
 const nav=[['home','Sākums',Home],['profile','Mans profils',UserRound],['friends','Draugi',Users],['messages','Ziņas',MessageCircle],['notifications','Paziņojumi',Bell]]
 const filtered=posts.filter(p=>(p.body+' '+p.display_name+' '+p.username).toLowerCase().includes(search.toLowerCase()))
 if(loading)return <div className="sj-loading">Savējie ielādējas…</div>
 return <div className="sj-app">
  <header className="sj-top"><button className="sj-menu" onClick={()=>setMobileMenu(!mobileMenu)}><Menu/></button><button className="sj-brand" onClick={()=>setActive('home')} aria-label="Savējie sākumlapa"><svg className="sj-brand-symbol" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="savGoldSocial" x1="8" y1="8" x2="56" y2="58" gradientUnits="userSpaceOnUse"><stop stopColor="#FFE6A0"/><stop offset=".48" stopColor="#F6B94F"/><stop offset="1" stopColor="#C87925"/></linearGradient></defs><g fill="url(#savGoldSocial)"><circle cx="32" cy="16.5" r="7.2"/><circle cx="13.8" cy="24" r="5.6"/><circle cx="50.2" cy="24" r="5.6"/></g><path d="M17.8 49.5c.7-10.1 5.8-16 14.2-16s13.5 5.9 14.2 16c.1 1.8-1.3 3.2-3.1 3.2H20.9c-1.8 0-3.2-1.4-3.1-3.2Z" fill="url(#savGoldSocial)"/><path d="M5.2 47.7c.5-7.3 4-11.2 9.2-11.2 2.6 0 4.8 1.1 6.4 3.1M58.8 47.7c-.5-7.3-4-11.2-9.2-11.2-2.6 0-4.8 1.1-6.4 3.1" fill="none" stroke="url(#savGoldSocial)" strokeWidth="4.4" strokeLinecap="round"/><path d="M7.5 54.5c.1-2.2.3-4.2.7-5.9M56.5 54.5c-.1-2.2-.3-4.2-.7-5.9" fill="none" stroke="#E8A842" strokeWidth="2.4" strokeLinecap="round" opacity=".8"/></svg><span>Savējie</span></button><label className="sj-search"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Meklēt Savējos un ierakstus…"/></label><button className="sj-user" onClick={()=>setActive('profile')}><Avatar user={user} size={34}/><span>{user.display_name}</span></button></header>
  <div className="sj-layout">
   <aside className={'sj-sidebar '+(mobileMenu?'open':'')}><div className="sj-mini-profile"><Avatar user={user} size={66}/><b>{user.display_name}</b><span>@{user.username}</span><small>{user.bio||'Tava kopiena sākas šeit.'}</small><div className="sj-sidebar-stats"><div><b>{stats.friends}</b><span>Draugi</span></div><div><b>{stats.posts}</b><span>Ieraksti</span></div><div><b>{stats.groups}</b><span>Grupas</span></div></div></div><nav>{nav.map(([id,label,Icon])=><button key={id} className={active===id?'active':''} onClick={()=>{setActive(id);setMobileMenu(false)}}><Icon size={19}/>{label}</button>)}</nav><div className="sj-side-bottom"><span>Privāta vieta taviem cilvēkiem.</span><button onClick={async()=>{await fetch('/api/auth/logout',{method:'POST',credentials:'same-origin'});location.reload()}}><LogOut size={17}/> Iziet no konta</button></div></aside>
   <main className="sj-main">
    {active==='home'&&<><section className="sj-welcome"><span>LAIPNI LŪDZAM, {user.display_name.toLocaleUpperCase('lv-LV')}</span><h1>Tavi cilvēki.<br/><em>Tavi mirkļi.</em></h1><p>Vieta, kur būt kopā ar tiem, kas ir svarīgi.</p></section>
     <form className="sj-composer" onSubmit={publish}><div className="sj-compose-top"><Avatar user={user}/><textarea value={draft} onChange={e=>setDraft(e.target.value)} maxLength={2000} placeholder="Kas jauns tavā dzīvē? Dalies ar savējiem…"/></div><div className="sj-compose-bottom"><span><Image size={17}/> Foto un video — drīzumā</span><button disabled={!draft.trim()||busy}><Send size={17}/>{busy?'Publicē…':'Publicēt'}</button></div></form>
     <div className="sj-feed-title"><div><span>TAVA KOPIENA</span><h2>Jaunākie ieraksti</h2></div><small>{posts.length} ieraksti</small></div>
     {error&&<div className="sj-error">{error}</div>}
     {filtered.length===0?<div className="sj-empty"><div>✦</div><h3>Šeit sāksies jūsu stāsti.</h3><p>Publicē pirmo ierakstu — tavi cilvēki to redzēs šajā plūsmā.</p></div>:filtered.map(post=><article className="sj-post" key={post.id}><div className="sj-post-head"><Avatar user={{display_name:post.display_name,username:post.username,avatar_url:post.avatar_url}}/><div><b>{post.display_name}</b><small>@{post.username} · {dateLabel(post.created_at)}</small></div><span className="sj-private">Savējie</span></div><p>{post.body}</p><div className="sj-post-actions"><button className={liked.includes(post.id)?'liked':''} onClick={()=>setLiked(v=>v.includes(post.id)?v.filter(x=>x!==post.id):[...v,post.id])}><Heart size={18}/> Patīk</button><button onClick={()=>setNotice('Komentāri tiks pievienoti nākamajā solī.')}><MessageSquare size={18}/> Komentēt</button><button onClick={()=>setNotice('Dalīšanās tiks pievienota nākamajā solī.')}><Send size={17}/> Dalīties</button></div></article>)}
    </>}
    {active==='profile'&&<section className="sj-profile-page"><div className="sj-cover"/><div className="sj-profile-body"><Avatar user={user} size={92}/><div className="sj-profile-title"><div><span>MANS PROFILS</span><h1>{user.display_name}</h1><small>@{user.username}</small></div><button onClick={()=>setEditing(true)}><Pencil size={16}/> Rediģēt profilu</button></div><p>{user.bio||'Pievieno īsu aprakstu par sevi.'}</p><div className="sj-profile-stats"><span><b>{stats.posts}</b> Ieraksti</span><span><b>{stats.friends}</b> Draugi</span><span><b>{stats.groups}</b> Grupas</span></div></div></section>}
    {active!=='home'&&active!=='profile'&&<section className="sj-placeholder"><span>SAVĒJIE</span><h1>{nav.find(n=>n[0]===active)?.[1]||'Sākums'}</h1><p>Šo sadaļu pieslēgsim nākamajā izstrādes posmā. Tavs konts un profils jau darbojas.</p></section>}
   </main>
   <aside className="sj-right"><div className="sj-right-card"><span>SAVĒJIE</span><h3>Šī ir tava vieta.</h3><p>Uzaicini draugus un ģimeni, lai veidotu savu privāto kopienu.</p></div><div className="sj-right-card"><span>PRIVĀTUMS</span><h3>Tikai tavs loks.</h3><p>Šobrīd redzami visi publicētie ieraksti. Draugu lokam paredzēto redzamību pievienosim, kad būs draugu sistēma.</p></div></aside>
  </div>
  {editing&&<div className="sj-overlay" onClick={()=>setEditing(false)}><form className="sj-edit" onClick={e=>e.stopPropagation()} onSubmit={saveProfile}><div className="sj-edit-head"><div><span>PERSONĪGĀ INFORMĀCIJA</span><h2>Rediģēt profilu</h2></div><button type="button" onClick={()=>setEditing(false)}><X/></button></div><label>Vārds un uzvārds<input value={profile.displayName} onChange={e=>setProfile(v=>({...v,displayName:e.target.value}))} minLength={2} maxLength={48} required/></label><label>Profila attēla saite<input type="url" placeholder="https://…" value={profile.avatarUrl} onChange={e=>setProfile(v=>({...v,avatarUrl:e.target.value}))}/><small>Attēlu augšupielādi no ierīces pieslēgsim ar Cloudflare R2.</small></label><label>Par mani<textarea value={profile.bio} onChange={e=>setProfile(v=>({...v,bio:e.target.value}))} maxLength={240} placeholder="Pastāsti nedaudz par sevi…"/></label>{error&&<div className="sj-error">{error}</div>}<div className="sj-edit-actions"><button type="button" className="sj-cancel" onClick={()=>setEditing(false)}>Atcelt</button><button className="sj-save" disabled={busy}>{busy?'Saglabā…':'Saglabāt izmaiņas'}</button></div></form></div>}
  {notice&&<div className="sj-toast">{notice}<button onClick={()=>setNotice('')}><X size={15}/></button></div>}
  <nav className="sj-mobile-nav">{nav.map(([id,label,Icon])=><button key={id} className={active===id?'active':''} onClick={()=>setActive(id)}><Icon size={19}/><small>{label}</small></button>)}</nav>
 </div>
}
