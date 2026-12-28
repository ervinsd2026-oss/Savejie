import React, { useEffect, useMemo, useState } from 'react'
import { Megaphone, ArrowLeft, ArrowRight, Check, ImagePlus, Link2, Building2, Eye, Clock3, ShieldCheck, X, UploadCloud } from 'lucide-react'
import './ads.css'

const plans = [
  { id:'silver', name:'SILVER', days:7, price:'5,99 €', color:'#C5CCD6', tint:'rgba(197,204,214,.12)', description:'Lieliski īslaicīgam piedāvājumam.' },
  { id:'gold', name:'GOLD', days:15, price:'9,99 €', color:'#E7B84F', tint:'rgba(231,184,79,.12)', description:'Vairāk laika, lai sasniegtu klientus.', popular:true },
  { id:'platinum', name:'PLATINUM', days:30, price:'17,99 €', color:'#B58AE8', tint:'rgba(181,138,232,.12)', description:'Ilgākai un stabilai redzamībai.' }
]
const initial = { business:'', title:'', category:'Pakalpojumi', description:'', website:'', contact:'', contactEmail:'', cta:'Uzzināt vairāk' }

export default function Ads({ user, guest = false }) {
  const [step,setStep] = useState(1)
  const [planId,setPlanId] = useState('gold')
  const [form,setForm] = useState(initial)
  const [file,setFile] = useState(null)
  const [fileDuration,setFileDuration] = useState(0)
  const [preview,setPreview] = useState('')
  const [showNotice,setShowNotice] = useState(false)
  const [errors,setErrors] = useState({})
  const [orders,setOrders] = useState([])
  const [activeAds,setActiveAds] = useState([])
  const [submitting,setSubmitting] = useState(false)
  const [paymentReady,setPaymentReady] = useState(false)
  const [loadError,setLoadError] = useState('')
  const plan = plans.find(p=>p.id===planId) || plans[1]
  const loadAds = async()=>{try{const r=await fetch('/api/ads',{credentials:'same-origin',headers:{accept:'application/json'}});const d=await r.json();if(!r.ok)throw new Error(d.error||'Neizdevās ielādēt reklāmas.');setOrders(d.my_ads||[]);setActiveAds(d.ads||[]);setLoadError('')}catch(e){setLoadError(e.message)}}
  useEffect(()=>{if(!guest)loadAds()},[guest])
  useEffect(()=>{let alive=true;fetch('/api/payment-status',{headers:{accept:'application/json'}}).then(r=>r.json()).then(d=>{if(alive)setPaymentReady(!!d.stripeConfigured)}).catch(()=>{if(alive)setPaymentReady(false)});return()=>{alive=false}},[])
  const cancelOrder = async(id)=>{try{const r=await fetch('/api/ads',{method:'DELETE',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({id})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Neizdevās atcelt pasūtījumu.');await loadAds()}catch(e){setLoadError(e.message)}}
  const submitOrder = async()=>{
    if(submitting)return
    if(!paymentReady){setErrors(v=>({...v,submit:'Maksājumu sistēma vēl nav aktivizēta. Reklāmas pasūtījumu pašlaik nevar apmaksāt.'}));return}
    if(!validate())return
    setSubmitting(true)
    try{
      const data=new FormData()
      data.append('planId',planId)
      Object.entries(form).forEach(([key,value])=>data.append(key,value))
      data.append('media',file)
      const endpoint=guest?'/api/ads/guest':'/api/ads'
      if(fileDuration)data.append('durationSeconds',String(fileDuration))
      const readApiResponse=async(response,stage)=>{
        const raw=await response.text()
        let parsed
        try{parsed=raw?JSON.parse(raw):{}}catch{
          console.error('Savējie API returned non-JSON response:',{stage,status:response.status,url:response.url,contentType:response.headers.get('content-type')})
          throw new Error(stage+' serveris atgrieza nederīgu atbildi (HTTP '+response.status+'). Lūdzu, mēģini vēlreiz.')
        }
        if(!response.ok)throw new Error(parsed.error||stage+' pieprasījums neizdevās (HTTP '+response.status+').')
        return parsed
      }
      const response=await fetch(endpoint,{method:'POST',credentials:'same-origin',body:data})
      const result=await readApiResponse(response,'Reklāmas saglabāšanas')
      if(!result.ad?.id)throw new Error('Serveris nesaglabāja reklāmas pasūtījumu.')
      const checkoutResponse=await fetch('/api/ads/checkout',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({id:result.ad.id,guest,contactEmail:guest?form.contactEmail:''})})
      const checkout=await readApiResponse(checkoutResponse,'Stripe maksājuma sagatavošanas')
      if(!checkout.url)throw new Error('Stripe neatgrieza maksājuma saiti. Maksājums netika veikts.')
      window.location.assign(checkout.url)
    }catch(error){setErrors(v=>({...v,submit:error.message}))}
    finally{setSubmitting(false)}
  }
  useEffect(()=>{ if(!file){setPreview('');return} const url=URL.createObjectURL(file);setPreview(url);return()=>URL.revokeObjectURL(url) },[file])
  const update = (key,value)=>{setForm(v=>({...v,[key]:value}));setErrors(v=>({...v,[key]:''}))}
  const validate = ()=>{
    const e={}
    if(!form.business.trim())e.business='Norādi uzņēmuma vai zīmola nosaukumu.'
    if(!form.title.trim())e.title='Ievadi reklāmas virsrakstu.'
    if(!form.description.trim())e.description='Pievieno īsu un saprotamu aprakstu.'
    if(guest&&(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.contactEmail.trim())))e.contactEmail='Ievadi derīgu e-pasta adresi pasūtījuma apstiprinājumam.'
    if(!file)e.file='Pievieno reklāmas attēlu vai video.'
    if(form.website.trim()&&!/^https?:\/\//i.test(form.website.trim()))e.website='Saitei jāsākas ar https:// vai http://.'
    setErrors(e)
    return Object.keys(e).length===0
  }
  const chooseFile=e=>{
    const f=e.target.files?.[0]
    if(!f)return
    const video=f.type.startsWith('video/')
    const image=f.type.startsWith('image/')
    if(!image&&!video){setErrors(v=>({...v,file:'Atļauts attēls vai video.'}));return}
    if(f.size>(video?50:12)*1024*1024){setErrors(v=>({...v,file:video?'Video nedrīkst pārsniegt 50 MB.':'Attēls nedrīkst pārsniegt 12 MB.'}));return}
    if(video){
      const url=URL.createObjectURL(f),probe=document.createElement('video')
      probe.preload='metadata'
      probe.onloadedmetadata=()=>{const seconds=probe.duration;URL.revokeObjectURL(url);if(!Number.isFinite(seconds)||seconds<=0||seconds>60){setFile(null);setFileDuration(0);setErrors(v=>({...v,file:'Reklāmas video nedrīkst būt garāks par 60 sekundēm.'}));return}setFile(f);setFileDuration(seconds);setErrors(v=>({...v,file:''}))}
      probe.onerror=()=>{URL.revokeObjectURL(url);setFile(null);setFileDuration(0);setErrors(v=>({...v,file:'Neizdevās pārbaudīt video ilgumu.'}))}
      probe.src=url
      return
    }
    setFile(f);setFileDuration(0);setErrors(v=>({...v,file:''}))
  }
  const next=()=>{if(step===1){setStep(2);return}if(step===2&&validate())setStep(3)}
  const reset=()=>{setStep(1);setForm(initial);setFile(null);setFileDuration(0);setErrors({});setShowNotice(false)}
  const fieldsReady=useMemo(()=>!!(form.business.trim()&&form.title.trim()&&form.description.trim()&&file),[form,file])
  return <section className="sj-ads-page">
    <div className="sj-ads-heading">
      {guest&&<a className="sj-ads-close" href="/" aria-label="Aizvērt reklāmas sadaļu un atgriezties pie pieslēgšanās" title="Atgriezties pie pieslēgšanās"><X size={21}/></a>}
      <div><span className="sj-ads-eyebrow"><Megaphone size={14}/> SAVĒJIE REKLĀMAS</span><h1>Reklamē savu <em>ideju.</em></h1><p>Parādi savu uzņēmumu, pakalpojumu vai īpašo piedāvājumu Savējie kopienai.</p>{guest&&<p className="sj-ads-guest-note">Reklāmu vari pieteikt bez Savējie konta. Tev būs vajadzīga e-pasta adrese pasūtījuma informācijai.</p>}</div>
      <div className="sj-ads-heading-mark"><Megaphone size={31}/><span>REKLĀMAS<br/>PLATFORMA</span></div>
    </div>
    <div className="sj-ads-tabs" aria-label="Reklāmas izveides soļi">
      {[['1','Plāns'],['2','Informācija'],['3','Priekšskatījums']].map(([n,label])=><div key={n} className={'sj-ads-tab '+(step===Number(n)?'active':'')+(step>Number(n)?' done':'')}><span>{step>Number(n)?<Check size={14}/>:n}</span>{label}</div>)}
    </div>
    {step===1&&<div className="sj-ads-content">
      <div className="sj-ads-section-title"><div><span>01 / IZVĒLIES REDZAMĪBAS ILGUMU</span><h2>Izvēlies reklāmas plānu</h2><p>Izvēlies, cik ilgi tava reklāma būs redzama sadaļā “Reklāmas”.</p></div><span className="sj-ads-sec-icon"><Clock3/></span></div>
      <div className="sj-ads-plans">{plans.map(p=><button type="button" key={p.id} onClick={()=>setPlanId(p.id)} className={'sj-ads-plan '+p.id+(planId===p.id?' selected':'')} style={{'--plan-color':p.color,'--plan-tint':p.tint}}>{p.popular&&<span className="sj-ads-popular">POPULĀRĀKAIS</span>}<span className="sj-ads-plan-name">{p.name}</span><strong>{p.days}<small> dienas</small></strong><span className="sj-ads-plan-price">{p.price}</span><span className="sj-ads-plan-desc">{p.description}</span><span className="sj-ads-plan-select">{planId===p.id?<><Check size={15}/> Izvēlēts</>:'Izvēlēties plānu'}</span></button>)}</div>
      <div className="sj-ads-info"><ShieldCheck size={19}/><span><b>Droša pasūtījuma plūsma</b><small>Reklāma netiks publicēta pirms maksājuma apstiprināšanas un satura pārbaudes.</small></span></div>
      <div className="sj-ads-actions"><span>Izvēlētais plāns: <b style={{color:plan.color}}>{plan.name} · {plan.days} dienas</b></span><button type="button" className="sj-ads-primary" onClick={next}>Turpināt <ArrowRight size={17}/></button></div>
    </div>}
    {step===2&&<div className="sj-ads-content">
      <div className="sj-ads-section-title"><div><span>02 / REKLĀMAS SATURS</span><h2>Pastāsti par savu piedāvājumu</h2><p>Aizpildi informāciju, ko cilvēki redzēs tavā reklāmā.</p></div><span className="sj-ads-sec-icon"><Building2/></span></div>
      <div className="sj-ads-form-grid">
        <label className="sj-ads-field"><span>Uzņēmuma vai zīmola nosaukums <i>*</i></span><input value={form.business} onChange={e=>update('business',e.target.value)} placeholder="Piemēram, Ziedu studija Rīga" maxLength={70}/>{errors.business&&<small className="sj-ads-error">{errors.business}</small>}</label>
        <label className="sj-ads-field"><span>Reklāmas kategorija <i>*</i></span><select value={form.category} onChange={e=>update('category',e.target.value)}>{['Pakalpojumi','Veikali un iepirkšanās','Ēdieni un restorāni','Skaistums un veselība','Auto un transports','Nekustamais īpašums','Izglītība','Pasākumi','Cits'].map(x=><option key={x}>{x}</option>)}</select></label>
        <label className="sj-ads-field full"><span>Reklāmas virsraksts <i>*</i></span><input value={form.title} onChange={e=>update('title',e.target.value)} placeholder="Īss, uzmanību piesaistošs virsraksts" maxLength={90}/><small>{form.title.length}/90 rakstzīmes</small>{errors.title&&<small className="sj-ads-error">{errors.title}</small>}</label>
        <label className="sj-ads-field full"><span>Reklāmas apraksts <i>*</i></span><textarea value={form.description} onChange={e=>update('description',e.target.value)} placeholder="Apraksti savu produktu, pakalpojumu vai īpašo piedāvājumu. Kas to padara vērtīgu klientam?" rows={5} maxLength={500}/><small>{form.description.length}/500 rakstzīmes</small>{errors.description&&<small className="sj-ads-error">{errors.description}</small>}</label>
        <div className="sj-ads-field full"><span>Reklāmas attēls vai video <i>*</i></span><label className="sj-ads-upload">{preview?(file?.type.startsWith('video/')?<video src={preview} controls/>:<img src={preview} alt="Reklāmas priekšskatījums"/>):<><UploadCloud size={28}/><b>Augšupielādē reklāmas materiālu</b><small>Attēls līdz 12 MB vai video līdz 50 MB · video līdz 60 sekundēm</small><span className="sj-ads-upload-btn"><ImagePlus size={16}/> Izvēlēties failu</span></>}<input type="file" accept="image/*,video/mp4,video/webm" onChange={chooseFile}/>{preview&&<span className="sj-ads-change-file"><ImagePlus size={15}/> Mainīt failu</span>}</label>{errors.file&&<small className="sj-ads-error">{errors.file}</small>}</div>
        <label className="sj-ads-field"><span>Mājaslapas vai reklāmas saite <i>(nav obligāti)</i></span><input value={form.website} onChange={e=>update('website',e.target.value)} placeholder="https://www.tavsuznemums.lv (nav obligāti)"/>{errors.website&&<small className="sj-ads-error">{errors.website}</small>}</label>
        <label className="sj-ads-field"><span>Kontaktinformācija klientiem</span><input value={form.contact} onChange={e=>update('contact',e.target.value)} placeholder="Tālrunis vai e-pasts"/></label>{guest&&<label className="sj-ads-field full"><span>Tavs e-pasts pasūtījuma apstiprinājumam <i>*</i></span><input type="email" value={form.contactEmail} onChange={e=>update('contactEmail',e.target.value)} placeholder="tavs@epasts.lv" autoComplete="email" required/><small>Šī adrese paredzēta saziņai par pasūtījumu un netiks attēlota reklāmā. Automātiskie e-pasta paziņojumi tiks pieslēgti kopā ar e-pasta servisu.</small>{errors.contactEmail&&<small className="sj-ads-error">{errors.contactEmail}</small>}</label>}
        <label className="sj-ads-field full"><span>Pogas teksts</span><select value={form.cta} onChange={e=>update('cta',e.target.value)}>{['Uzzināt vairāk','Apmeklēt mājaslapu','Sazināties','Pieteikties','Apskatīt piedāvājumu'].map(x=><option key={x}>{x}</option>)}</select></label>
      </div>
      <div className="sj-ads-form-note"><ShieldCheck size={17}/> Reklāma tiks publicēta tikai pēc maksājuma apstiprināšanas. Izvēlētais termiņš sāksies no reklāmas aktivizēšanas brīža.</div>
      <div className="sj-ads-actions"><button type="button" className="sj-ads-back" onClick={()=>setStep(1)}><ArrowLeft size={16}/> Atpakaļ</button><span><b style={{color:plan.color}}>{plan.name} · {plan.price}</b></span><button type="button" className="sj-ads-primary" onClick={next}>Priekšskatīt reklāmu <ArrowRight size={17}/></button></div>
    </div>}
    {step===3&&<div className="sj-ads-content">
      <div className="sj-ads-section-title"><div><span>03 / PĀRBAUDI PIRMS IESNIEGŠANAS</span><h2>Šādi izskatīsies tava reklāma</h2><p>Pārbaudi tekstu un attēlu. Ja nepieciešams, vari atgriezties un veikt labojumus.</p></div><span className="sj-ads-sec-icon"><Eye/></span></div>
      <div className="sj-ads-preview-layout"><article className="sj-ads-preview-card"><div className="sj-ads-preview-label"><Megaphone size={14}/> REKLĀMA <span style={{color:plan.color}}>{plan.name}</span></div>{preview&&(file?.type.startsWith('video/')?<video className="sj-ads-preview-media" src={preview} controls/>:<img className="sj-ads-preview-media" src={preview} alt="Reklāmas attēls"/>)}<div className="sj-ads-preview-copy"><small>{form.category} · {form.business||'Uzņēmuma nosaukums'}</small><h3>{form.title||'Tavas reklāmas virsraksts'}</h3><p>{form.description||'Tavs reklāmas apraksts būs redzams šeit.'}</p>{(form.website||form.contact)&&<span className="sj-ads-preview-link"><Link2 size={14}/>{form.website||form.contact}</span>}<button type="button" className="sj-ads-preview-cta">{form.cta}</button></div></article>
        <aside className="sj-ads-order-summary"><span>REKLĀMAS PASŪTĪJUMS</span><h3>{plan.name}</h3><div><small>Redzamības ilgums</small><b>{plan.days} dienas</b></div><div><small>Plāna cena</small><b>{plan.price}</b></div><div className="sj-ads-total"><small>Kopā apmaksai</small><strong>{plan.price}</strong></div><p><ShieldCheck size={15}/> Publicēšana pēc maksājuma apstiprināšanas. Termiņš sākas aktivizēšanas brīdī.</p><button type="button" disabled={submitting||!paymentReady} onClick={submitOrder}>{submitting?'Atver maksājumu…':paymentReady?'Apmaksāt ar karti':'Maksājumi nav aktivizēti'}</button><small className="sj-ads-payment-hint">{paymentReady?'Pēc apmaksas apstiprināšanas reklāma automātiski tiks aktivizēta.':'Maksājumu sistēma vēl tiek pieslēgta. Pasūtījumi pašlaik netiek pieņemti.'}</small>{errors.submit&&<small className="sj-ads-error">{errors.submit}</small>}</aside>
      </div>
      <div className="sj-ads-actions"><button type="button" className="sj-ads-back" onClick={()=>setStep(2)}><ArrowLeft size={16}/> Labot informāciju</button><button type="button" className="sj-ads-reset" onClick={reset}><X size={15}/> Sākt no jauna</button></div>
    </div>}
    {showNotice&&<div className="sj-ads-modal-backdrop" onClick={()=>setShowNotice(false)}><div className="sj-ads-modal" onClick={e=>e.stopPropagation()}><button type="button" onClick={()=>setShowNotice(false)}><X/></button><ShieldCheck size={30}/><h3>Reklāmas pasūtījums saglabāts</h3><p>Pasūtījums ir saglabāts un gaida apmaksu. Reklāma netiks publicēta un tās 7, 15 vai 30 dienu termiņš nesāksies, kamēr maksājums nebūs apstiprināts. Pašlaik nauda netika iekasēta.</p></div></div>}
    {!guest&&<section className="sj-ads-dashboard">
      <div className="sj-ads-section-title"><div><span>REKLĀMU PĀRVALDĪBA</span><h2>Mani reklāmas pasūtījumi</h2><p>Šeit redzēsi pasūtījumu statusu un aktīvās reklāmas.</p></div></div>
      {loadError&&<p className="sj-ads-error">{loadError}</p>}
      {guest?null:orders.length===0?<p className="sj-ads-dashboard-empty">Te vēl nav neviena reklāmas pasūtījuma.</p>:<div className="sj-ads-order-list">{orders.map(order=><article className="sj-ads-order-row" key={order.id}><div><b>{order.business} · {order.title}</b><small>{order.plan_name} · {order.duration_days} dienas · {order.price} €</small></div><div className="sj-ads-order-actions"><span className={'sj-ads-status '+order.status}>{order.status==='pending_payment'?'Gaida apmaksu':order.status==='active'?'Aktīva':order.status==='expired'?'Beigusies':order.status==='cancelled'?'Atcelta':order.status}</span>{order.status==='pending_payment'&&<button type="button" onClick={()=>cancelOrder(order.id)}>Atcelt</button>}</div></article>)}</div>}
      {activeAds.length>0&&<><h3 className="sj-ads-live-heading">Pašlaik aktīvās reklāmas</h3><div className="sj-ads-live-grid">{activeAds.map(ad=><article className="sj-ads-live-card" key={ad.id}>{ad.media_type==='video'?<video src={ad.media_url} controls/>:<img src={ad.media_url} alt={ad.title}/>}<div><small>{ad.category} · {ad.business}</small><b>{ad.title}</b><p>{ad.description}</p><small>Aktīva līdz {new Date(ad.expires_at).toLocaleString('lv-LV')}</small></div></article>)}</div></>}
    </section>}
    {guest&&<div className="sj-ads-public-contact">Jautājumi par reklāmu? Raksti uz <a href="mailto:savejie.id@gmail.com">savejie.id@gmail.com</a> · <a href="/">Atpakaļ uz Savējiem</a></div>}
  </section>
}
