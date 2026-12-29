import React,{useCallback,useEffect,useState} from 'react'
import {Globe2,MapPin,Plus,Image as ImageIcon,Video,Heart,MessageCircle,Send,Trash2,X,RefreshCw,Camera,Compass,Smile} from 'lucide-react'
import './WorldWindow.css'

const categories=[['Ikdiena','Ikdiena'],['Vieta','Skaista vieta'],['Tradīcijas','Tradīcijas'],['Fotoattēls','Fotogrāfija'],['Video','Video']]
const reactionChoices=[['heart_bloom','❤️'],['love_eyes','😍'],['smile','😊'],['laugh','😂'],['hug','🥰'],['kiss','😘'],['clap','👏'],['thumbs_up','👍'],['fire','🔥'],['wow','😮'],['sad','😢'],['cry','😭'],['thinking','🤔'],['cool','😎'],['party','🥳'],['hands','🙏'],['handshake','🤝'],['muscle','💪'],['heart_hands','🫶'],['sparkles','✨'],['celebrate','🎉'],['flower','🌸'],['rainbow','🌈'],['earth','🌍'],['dog','🐶'],['cat','🐱'],['star','⭐'],['hundred','💯']];
const composeEmojis=['😀','😃','😄','😁','😆','😅','😂','🤣','🥲','🥹','😊','🙂','🙃','😉','😍','🥰','😘','🤗','🤭','🫢','🫣','🤔','🫡','😎','🤓','🥳','😴','🥱','😮','😯','😲','😳','🥺','😭','😢','😤','😠','😡','🤯','🫠','🥶','🥵','🤧','🤒','🤕','🤢','🤮','😷','💀','👻','🤖','❤️','🧡','💛','💚','💙','💜','🩷','🩵','🤍','🖤','🤎','💔','💕','💞','💓','💗','💖','💘','💝','💟','❤️‍🔥','❤️‍🩹','👍','👎','👏','🙌','🫶','🙏','🤝','💪','👋','🤟','✌️','👌','🫰','🤞','✊','👊','🫵','🔥','✨','⭐','🌟','💫','🎉','🎊','🎈','🎁','🌹','🌸','🌷','🌻','🦋','🌈','☀️','🌙','🌍','🌎','🌏','🐶','🐱','🐼','🦊','🐸','🐵','🦄','🐝','🐢','🐬','🐳','🦁','🐧','🐰','🍕','🍔','🍟','🍓','🍒','🍉','🍩','🍪','🍰','🎂','☕','🧋','⚽','🏀','🎮','🎵','🎧','🚀','✈️','🏆','💯'];
const emojiFor=key=>reactionChoices.find(x=>x[0]===key)?.[1]||'✨'
const dateText=value=>{try{return new Intl.DateTimeFormat('lv-LV',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}).format(new Date(value))}catch{return ''}}
async function readJson(response){const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||'Pieprasījums neizdevās.');return data}
async function videoFrames(file){
 if(!file?.type?.startsWith('video/'))return [];
 const url=URL.createObjectURL(file),video=document.createElement('video'),canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 video.muted=true;video.playsInline=true;video.preload='metadata';
 try{
  await new Promise((resolve,reject)=>{video.onloadedmetadata=resolve;video.onerror=()=>reject(new Error('Neizdevās nolasīt video.'));video.src=url});
  if(!video.duration||!ctx)throw new Error('Neizdevās sagatavot video satura pārbaudei.');
  const scale=Math.min(1,640/Math.max(video.videoWidth,video.videoHeight));canvas.width=Math.max(1,Math.round(video.videoWidth*scale));canvas.height=Math.max(1,Math.round(video.videoHeight*scale));
  const result=[];
  for(const ratio of [.2,.5,.8]){
   await new Promise((resolve,reject)=>{video.onseeked=resolve;video.onerror=()=>reject(new Error('Neizdevās nolasīt video kadru.'));video.currentTime=Math.min(Math.max(.05,video.duration*ratio),Math.max(.05,video.duration-.05))});
   ctx.drawImage(video,0,0,canvas.width,canvas.height);
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.68));
   if(blob)result.push(new File([blob],'world-frame.jpg',{type:'image/jpeg'}));
  }
  return result;
 }finally{URL.revokeObjectURL(url);video.removeAttribute('src');video.load()}
}

export default function WorldWindow({user}){
 const [posts,setPosts]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[notice,setNotice]=useState('')
 const [formOpen,setFormOpen]=useState(false),[body,setBody]=useState(''),[location,setLocation]=useState(''),[category,setCategory]=useState('Ikdiena'),[file,setFile]=useState(null),[publishing,setPublishing]=useState(false),[emojiOpen,setEmojiOpen]=useState(false),[reactionPicker,setReactionPicker]=useState(''),[commentEmojiPicker,setCommentEmojiPicker]=useState('')
 const [filter,setFilter]=useState('Visi'),[comments,setComments]=useState({}),[commentsOpen,setCommentsOpen]=useState({}),[commentDrafts,setCommentDrafts]=useState({}),[replyDrafts,setReplyDrafts]=useState({}),[replyTo,setReplyTo]=useState({}),[busy,setBusy]=useState({})
 const load=useCallback(async()=>{try{const data=await readJson(await fetch('/api/world-window',{credentials:'same-origin'}));setPosts(data.posts||[]);setError('')}catch(e){setError(e.message)}finally{setLoading(false)}},[])
 useEffect(()=>{load();const t=setInterval(load,45000);return()=>clearInterval(t)},[load])
 const visible=filter==='Visi'?posts:posts.filter(p=>p.world_category===filter)
 const insertCommentEmoji=(target,emoji)=>{if(target.startsWith('reply:')){const id=target.slice(6);setReplyDrafts(v=>({...v,[id]:(v[id]||'')+emoji}))}else setCommentDrafts(v=>({...v,[target]:(v[target]||'')+emoji}));setCommentEmojiPicker('')}
 const publish=async e=>{
  e.preventDefault();setError('');setNotice('');
  if(!file){setError('Pievieno fotogrāfiju vai video.');return}
  if(!file.type.startsWith('image/')&&!file.type.startsWith('video/')){setError('Atļauts pievienot fotogrāfiju vai video.');return}
  const fd=new FormData();fd.set('body',body.trim());fd.set('post_type','world_window');fd.set('visibility','public');fd.set('world_location',location.trim());fd.set('world_category',category);fd.set('media',file);
  setPublishing(true);
  try{
   const frames=file.type.startsWith('video/')?await videoFrames(file):[file];
   frames.slice(0,3).forEach(frame=>fd.append('moderation_images',frame));
   const data=await readJson(await fetch('/api/posts',{method:'POST',credentials:'same-origin',body:fd}));
   if(data.review_pending){setNotice(data.message||'Publikācija nosūtīta izvērtēšanai.');}
   else{setNotice('Tavs mirklis ir publicēts visai Savējie kopienai!');}
   setBody('');setLocation('');setCategory('Ikdiena');setFile(null);setFormOpen(false);await load();
  }catch(e){setError(e.message)}finally{setPublishing(false)}
 }
 const loadComments=async post=>{
  try{const data=await readJson(await fetch('/api/posts/'+post.id+'/interactions',{credentials:'same-origin'}));setComments(v=>({...v,[post.id]:data.comments||[]}));setCommentsOpen(v=>({...v,[post.id]:!v[post.id]}))}
  catch(e){setError(e.message)}
 }
 const react=async(post,key)=>{
  try{const data=await readJson(await fetch('/api/posts/'+post.id+'/interactions',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({action:'reaction',reaction:key})}));setPosts(v=>v.map(p=>p.id===post.id?{...p,reactions:data.reactions||[]}:p))}
  catch(e){setError(e.message)}
 }
 const sendComment=async(post,e)=>{
  e.preventDefault();const text=(commentDrafts[post.id]||'').trim();if(!text||busy[post.id])return;setBusy(v=>({...v,[post.id]:true}));
  try{const data=await readJson(await fetch('/api/posts/'+post.id+'/interactions',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({action:'comment',body:text})}));setComments(v=>({...v,[post.id]:[...(v[post.id]||[]),data.comment]}));setCommentDrafts(v=>({...v,[post.id]:''}));setPosts(v=>v.map(p=>p.id===post.id?{...p,comments:(p.comments||0)+1}:p))}
  catch(e){setError(e.message)}finally{setBusy(v=>({...v,[post.id]:false}))}
 }
 const sendReply=async(post,comment,e)=>{
  e.preventDefault();const text=(replyDrafts[comment.id]||'').trim();if(!text||busy[comment.id])return;setBusy(v=>({...v,[comment.id]:true}));
  try{const data=await readJson(await fetch('/api/posts/'+post.id+'/interactions',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({action:'reply',commentId:comment.id,body:text})}));setComments(v=>({...v,[post.id]:(v[post.id]||[]).map(c=>c.id===comment.id?{...c,replies:[...(c.replies||[]),data.reply]}:c)}));setReplyDrafts(v=>({...v,[comment.id]:''}));setReplyTo(v=>({...v,[comment.id]:false}))}
  catch(e){setError(e.message)}finally{setBusy(v=>({...v,[comment.id]:false}))}
 }
 const remove=async post=>{if(!window.confirm('Vai dzēst šo savu publikāciju?'))return;try{await readJson(await fetch('/api/posts/'+post.id,{method:'DELETE',credentials:'same-origin'}));setPosts(v=>v.filter(p=>p.id!==post.id))}catch(e){setError(e.message)}}
 return <section className="sj-world-window">
  <header className="sj-world-hero">
   <div className="sj-world-hero-copy"><span>SAVĒJIE • VISA PASAULE</span><h2>Logs uz pasauli</h2><p>Ielūkojies cilvēku ikdienā dažādās pasaules vietās. Dalies ar saviem mirkļiem, iepazīsti citas vietas un sarunājies ar Savējiem.</p><button type="button" onClick={()=>setFormOpen(v=>!v)}><Plus size={17}/> Pievienot savu mirkli</button></div>
   <div className="sj-world-hero-art"><img src="https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?w=1200&auto=format&fit=crop&q=85" alt="Pasaules ainava un ceļojumu skats"/><div><Globe2 size={20}/><b>Pasaule tuvāk nekā jebkad</b></div></div>
  </header>
  {notice&&<div className="sj-world-notice">{notice}</div>}{error&&<div className="sj-world-error">{error}</div>}
  {formOpen&&<form className="sj-world-compose" onSubmit={publish}>
   <div className="sj-world-compose-head"><div><span>DALIES AR SAVU PASAULI</span><h3>Pievieno jaunu mirkli</h3></div><button type="button" onClick={()=>setFormOpen(false)} aria-label="Aizvērt"><X size={18}/></button></div>
   <div className="sj-world-compose-text-wrap"><textarea value={body} onChange={e=>setBody(e.target.value)} maxLength={2000} placeholder="Ko vēlies parādīt pārējiem Savējiem?"/><button type="button" className="sj-world-emoji-toggle" onClick={()=>setEmojiOpen(v=>!v)} aria-expanded={emojiOpen} aria-label="Pievienot emocijzīmi"><Smile size={17}/></button>{emojiOpen&&<div className="sj-world-emoji-picker">{composeEmojis.map(emoji=><button type="button" key={emoji} onClick={()=>{setBody(v=>(v+emoji).slice(0,2000));setEmojiOpen(false)}}>{emoji}</button>)}</div>}</div>
   <div className="sj-world-fields"><label><span>Vieta (pēc izvēles)</span><input value={location} onChange={e=>setLocation(e.target.value)} maxLength={100} placeholder="Piemēram, Rīga, Latvija"/></label><label><span>Kategorija</span><select value={category} onChange={e=>setCategory(e.target.value)}>{categories.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label></div>
   <label className="sj-world-file"><input type="file" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime" onChange={e=>setFile(e.target.files?.[0]||null)}/><Camera size={19}/><span>{file?file.name:'Pievienot fotogrāfiju vai video'}</span><small>Fotogrāfiju un video izmērs atkarīgs no tava abonementa krātuves limita; video līdz 60 sekundēm</small></label>
   {file&&<div className="sj-world-file-preview">{file.type.startsWith('image/')?<img src={URL.createObjectURL(file)} alt="Izvēlētais attēls"/>:<span><Video size={24}/>{file.name}</span>}<button type="button" onClick={()=>setFile(null)}><X size={16}/> Noņemt</button></div>}
   <div className="sj-world-compose-foot"><small>Publikāciju redzēs visi reģistrētie Savējie lietotāji. Tā būs pieejama 30 dienas.</small><button type="submit" disabled={publishing||!file}>{publishing?<RefreshCw className="sj-world-spin" size={16}/>:<Send size={16}/>} Publicēt</button></div>
  </form>}
  <div className="sj-world-feed-head"><div><span>KOPIENAS MIRKĻI</span><h3>Ko Savējie redz pasaulē</h3><p>{posts.length} publikācijas no visas kopienas</p></div><button type="button" onClick={load}><RefreshCw size={16}/> Atjaunot</button></div>
  <div className="sj-world-filters">{['Visi',...categories.map(x=>x[0])].map(x=><button type="button" key={x} className={filter===x?'active':''} onClick={()=>setFilter(x)}>{x==='Visi'?'Visa pasaule':categories.find(c=>c[0]===x)?.[1]||x}</button>)}</div>
  {loading?<div className="sj-world-empty">Ielādējam pasaules mirkļus…</div>:visible.length===0?<div className="sj-world-empty"><Globe2 size={34}/><h3>Pasaule gaida tavus pirmos mirkļus!</h3><p>Šeit parādīsies Savējie publicētās fotogrāfijas un video. Pievieno pirmo mirkli un iedvesmo pārējos.</p><button type="button" onClick={()=>setFormOpen(true)}><Plus size={16}/> Pievienot pirmo mirkli</button></div>:<div className="sj-world-grid">{visible.map(post=><article className="sj-world-card" key={post.id}>
   <div className="sj-world-author"><div className="sj-world-avatar">{post.avatar_url?<img src={post.avatar_url} alt=""/>:<span>{(post.display_name||'S').slice(0,1).toUpperCase()}</span>}</div><div><b>{post.display_name}</b><small>@{post.username} · {dateText(post.created_at)}</small></div>{post.user_id===user?.id&&<button type="button" title="Dzēst savu publikāciju" onClick={()=>remove(post)}><Trash2 size={16}/></button>}</div>
   {post.media_type==='video'?<video className="sj-world-media" src={post.media_url} controls playsInline preload="metadata"/>:<img className="sj-world-media" src={post.media_url} alt={post.body||'Savējie kopienas fotogrāfija'} loading="lazy"/>}
   <div className="sj-world-card-content"><div className="sj-world-post-meta"><span>{categories.find(c=>c[0]===post.world_category)?.[1]||post.world_category}</span>{post.world_location&&<span><MapPin size={13}/>{post.world_location}</span>}</div>{post.body&&<p>{post.body}</p>}
    <div className="sj-world-actions"><div className="sj-world-reaction-control"><button type="button" className="sj-world-reaction-trigger" aria-label="Pievienot emoji reakciju" title="Pievienot emoji reakciju" aria-expanded={reactionPicker===post.id} onClick={()=>setReactionPicker(v=>v===post.id?'':post.id)}><Smile size={18}/><span>{(post.reactions||[]).reduce((sum,r)=>sum+Number(r.count||0),0)||''}</span></button>{reactionPicker===post.id&&<div className="sj-world-reaction-picker">{reactionChoices.map(([key,emoji])=>{const r=(post.reactions||[]).find(x=>x.key===key);return <button type="button" key={key} className={r?.mine?'active':''} onClick={()=>{react(post,key);setReactionPicker('')}} title="Pievienot reakciju">{emoji}</button>})}</div>}</div><button type="button" className="sj-world-comment-toggle" onClick={()=>commentsOpen[post.id]?setCommentsOpen(v=>({...v,[post.id]:false})):loadComments(post)}><MessageCircle size={16}/>{post.comments||0}</button></div>
    {commentsOpen[post.id]&&<div className="sj-world-comments"><div className="sj-world-comment-list">{(comments[post.id]||[]).map(comment=><div className="sj-world-comment" key={comment.id}><b>{comment.display_name}</b><p>{comment.body}</p><small>{dateText(comment.created_at)}</small><button type="button" onClick={()=>setReplyTo(v=>({...v,[comment.id]:!v[comment.id]}))}>Atbildēt</button>{(comment.replies||[]).map(reply=><div className="sj-world-reply" key={reply.id}><b>{reply.display_name}</b><p>{reply.body}</p></div>)}{replyTo[comment.id]&&<form onSubmit={e=>sendReply(post,comment,e)}><div className="sj-world-comment-input-wrap"><input value={replyDrafts[comment.id]||''} onChange={e=>setReplyDrafts(v=>({...v,[comment.id]:e.target.value}))} maxLength={500} placeholder={'Atbildēt '+comment.display_name+'…'}/><button type="button" className="sj-world-inline-emoji" aria-label="Pievienot emoji" onClick={()=>setCommentEmojiPicker(v=>v==='reply:'+comment.id?'':'reply:'+comment.id)}><Smile size={16}/></button>{commentEmojiPicker==='reply:'+comment.id&&<div className="sj-world-comment-emoji-picker">{composeEmojis.map(emoji=><button type="button" key={emoji} onClick={()=>insertCommentEmoji('reply:'+comment.id,emoji)}>{emoji}</button>)}</div>}</div><button type="submit" disabled={busy[comment.id]}><Send size={14}/></button></form>}</div>)}</div><form className="sj-world-comment-form" onSubmit={e=>sendComment(post,e)}><div className="sj-world-comment-input-wrap"><input value={commentDrafts[post.id]||''} onChange={e=>setCommentDrafts(v=>({...v,[post.id]:e.target.value}))} maxLength={500} placeholder="Pievieno komentāru…"/><button type="button" className="sj-world-inline-emoji" aria-label="Pievienot emoji" onClick={()=>setCommentEmojiPicker(v=>v===post.id?'':post.id)}><Smile size={16}/></button>{commentEmojiPicker===post.id&&<div className="sj-world-comment-emoji-picker">{composeEmojis.map(emoji=><button type="button" key={emoji} onClick={()=>insertCommentEmoji(post.id,emoji)}>{emoji}</button>)}</div>}</div><button type="submit" disabled={busy[post.id]}><Send size={15}/></button></form></div>}
   </div>
  </article>)}</div>}
 </section>
}
