import React,{useCallback,useEffect,useRef,useState} from 'react';
import {Phone,PhoneOff,Video,VideoOff,Mic,MicOff,Camera,CameraOff,Volume2,X} from 'lucide-react';
import './calls.css';

export default function CallSystem({user,selectedConversation,conversationDetail,onRegister}){
 const [call,setCall]=useState(null);
 const [incoming,setIncoming]=useState(null);
 const [remoteStream,setRemoteStream]=useState(null);
 const [muted,setMuted]=useState(false);
 const [cameraOff,setCameraOff]=useState(false);
 const [speakerOn,setSpeakerOn]=useState(true);
 const [callError,setCallError]=useState('');
 const pcRef=useRef(null),localStreamRef=useRef(null),remoteStreamRef=useRef(null),remoteVideoRef=useRef(null),remoteAudioRef=useRef(null),localVideoRef=useRef(null);
 const callRef=useRef(null),pendingIceRef=useRef([]),localIceQueueRef=useRef([]),localIceReadyRef=useRef(false),seenRef=useRef(new Set()),mountedRef=useRef(true);
 const setCurrent=value=>{callRef.current=value;setCall(value)};
 const send=async(target,type,payload={},mode)=>{
  if(!target)return;
  const response=await fetch('/api/calls/'+target.conversationId,{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({callId:target.callId,signalType:type,payload,mode})});
  const data=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(data.error||'Neizdevās nosūtīt zvana signālu.');
 };
 const stopMedia=()=>{
  try{pcRef.current?.close()}catch{}
  pcRef.current=null;
  localStreamRef.current?.getTracks().forEach(track=>track.stop());
  localStreamRef.current=null;
  pendingIceRef.current=[];
  localIceQueueRef.current=[];localIceReadyRef.current=false;
  seenRef.current.clear();
  remoteStreamRef.current=null;
  setRemoteStream(null);setMuted(false);setCameraOff(false);
 };
 const finish=useCallback(async(notify=true,type='hangup')=>{
  const current=callRef.current;
  if(notify&&current?.conversationId&&current?.callId){
   try{await send(current,type,{})}catch{}
  }
  stopMedia();setCurrent(null);setIncoming(null);setCallError('');
 },[]);
 const makePeer=(target,deferLocalIce=false)=>{
  const pc=new RTCPeerConnection({iceServers:[
   {urls:'stun:stun.l.google.com:19302'},
   {urls:'stun:stun1.l.google.com:19302'}
  ]});
  pcRef.current=pc;
  pc.onicecandidate=event=>{if(!event.candidate)return;const candidate=event.candidate.toJSON();if(deferLocalIce&&!localIceReadyRef.current){localIceQueueRef.current.push(candidate);return}send(target,'ice',candidate).catch(error=>console.warn('Call ICE signal failed:',error))};
  pc.ontrack=event=>{
   let stream=event.streams?.[0];
   if(!stream){
    stream=remoteStreamRef.current||new MediaStream();
    if(!stream.getTracks().some(track=>track.id===event.track.id))stream.addTrack(event.track);
   }
   remoteStreamRef.current=stream;
   setRemoteStream(stream);
  };
  pc.onconnectionstatechange=()=>{
   if(pc.connectionState==='failed'){setCallError('Savienojumu neizdevās izveidot. Pārbaudi tīklu un mēģini vēlreiz.')}
   if(pc.connectionState==='connected'){setCallError('');if(callRef.current?.callId===target.callId)setCurrent({...callRef.current,status:'connected'});}
  };
  return pc;
 };
 const getMedia=async mode=>{
  if(!navigator.mediaDevices?.getUserMedia)throw new Error('Šajā pārlūkā nav pieejama kamera vai mikrofons. Atver Savējie ar HTTPS un atļauj piekļuvi.');
  const stream=await navigator.mediaDevices.getUserMedia({audio:true,video:mode==='video'?{width:{ideal:1280},height:{ideal:720},facingMode:'user'}:false});
  localStreamRef.current=stream;
  return stream;
 };
 const createCallId=()=>{
  if(globalThis.crypto?.randomUUID)return globalThis.crypto.randomUUID();
  if(!globalThis.crypto?.getRandomValues)throw new Error('Šajā pārlūkā nav pieejama droša zvana inicializācija. Atjaunini Chrome un mēģini vēlreiz.');
  const bytes=new Uint8Array(16);globalThis.crypto.getRandomValues(bytes);
  bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;
  const hex=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
  return hex.slice(0,8)+'-'+hex.slice(8,12)+'-'+hex.slice(12,16)+'-'+hex.slice(16,20)+'-'+hex.slice(20);
 };
 const startCall=useCallback(async(mode,conversationId,other)=>{
  if(callRef.current||!conversationId||!other?.id)return;
  let target=null;
  setCallError('');
  try{
   target={callId:createCallId(),conversationId,other,mode,direction:'outgoing',status:'calling',startedAt:Date.now()};
   setCurrent(target);
   const stream=await getMedia(mode);
   if(!mountedRef.current){stream.getTracks().forEach(track=>track.stop());return}
   localIceReadyRef.current=false;localIceQueueRef.current=[];
   const pc=makePeer(target,true);
   stream.getTracks().forEach(track=>pc.addTrack(track,stream));
   const offer=await pc.createOffer();
   await pc.setLocalDescription(offer);
   await send(target,'offer',{sdp:pc.localDescription,mode},mode);
   localIceReadyRef.current=true;
   const queuedLocalIce=localIceQueueRef.current.splice(0);
   for(const candidate of queuedLocalIce){try{await send(target,'ice',candidate)}catch(error){console.warn('Call ICE signal failed:',error)}}
  }catch(error){
   const message=error?.name==='NotAllowedError'?'Atļauj Savējie piekļuvi kamerai un mikrofonam Chrome iestatījumos.':
    error?.name==='NotFoundError'?'Šajā ierīcē netika atrasta kamera vai mikrofons.':
    error?.name==='NotReadableError'?'Kamera vai mikrofons jau tiek izmantots citā lietotnē.':
    error?.name==='OverconstrainedError'?'Xiaomi kamera neatbalstīja izvēlētos video iestatījumus. Mēģini vēlreiz.':
    error?.message||'Neizdevās sākt zvanu.';
   setCallError(message);stopMedia();
   if(target)setCurrent({...target,status:'failed'});
  }
 },[]);
 const acceptCall=async()=>{
  const item=incoming;if(!item||callRef.current)return;
  const target={callId:item.call_id,conversationId:item.conversation_id,other:{id:item.sender_id,display_name:item.display_name,username:item.username,avatar_url:item.avatar_url},mode:item.payload?.mode==='video'?'video':'audio',direction:'incoming',status:'connecting',startedAt:Date.now()};
  setCallError('');setCurrent(target);setIncoming(null);
  try{
   const stream=await getMedia(target.mode);
   localIceReadyRef.current=true;localIceQueueRef.current=[];
   const pc=makePeer(target);
   stream.getTracks().forEach(track=>pc.addTrack(track,stream));
   await pc.setRemoteDescription(new RTCSessionDescription(item.payload.sdp));
   const answer=await pc.createAnswer();
   await pc.setLocalDescription(answer);
   await send(target,'answer',{sdp:pc.localDescription});
   const queued=pendingIceRef.current.splice(0);
   for(const candidate of queued){try{await pc.addIceCandidate(new RTCIceCandidate(candidate))}catch{}}
   setCurrent({...target,status:'connecting'});
  }catch(error){
   const denied=error?.name==='NotAllowedError'||error?.name==='SecurityError';
   if(denied){
    stopMedia();setCurrent(null);setIncoming(item);
    setCallError('Pārlūks bloķē piekļuvi mikrofonam vai kamerai. Atļauj Savējie piekļuvi vietnes iestatījumos pie adreses joslas, pēc tam nospied “Pieņemt” vēlreiz. Zvans netiks automātiski noraidīts.');
    return;
   }
   setCallError(error.message||'Neizdevās pieņemt zvanu.');
   try{await send(target,'reject',{})}catch{}
   stopMedia();setCurrent(null);
  }
 };
 const rejectCall=async()=>{const item=incoming;if(item){try{await send({callId:item.call_id,conversationId:item.conversation_id},'reject',{})}catch{}}setIncoming(null)};
 const toggleMute=()=>{const next=!muted;localStreamRef.current?.getAudioTracks().forEach(t=>{t.enabled=!next});setMuted(next)};
 const toggleCamera=()=>{const next=!cameraOff;localStreamRef.current?.getVideoTracks().forEach(t=>{t.enabled=!next});setCameraOff(next)};
 useEffect(()=>{mountedRef.current=true;onRegister?.(startCall);return()=>{mountedRef.current=false;onRegister?.(null);stopMedia()}},[]);
 useEffect(()=>{
  let alive=true;
  const poll=async()=>{
   if(callRef.current||incoming)return;
   try{const response=await fetch('/api/calls',{credentials:'same-origin',cache:'no-store'});if(!response.ok)return;const data=await response.json();if(!alive||callRef.current)return;const first=(data.calls||[])[0];if(first&&!seenRef.current.has(first.call_id)){seenRef.current.add(first.call_id);setIncoming(first)}}
   catch{}
  };
  poll();const timer=setInterval(poll,1800);return()=>{alive=false;clearInterval(timer)};
 },[call,incoming]);
 useEffect(()=>{
  const current=call;if(!current)return;
  let alive=true,processing=false;
  const poll=async()=>{
   if(processing||!alive)return;processing=true;
   try{
    const response=await fetch('/api/calls/'+current.conversationId+'?callId='+encodeURIComponent(current.callId),{credentials:'same-origin',cache:'no-store'});
    if(!response.ok)return;
    const data=await response.json();
    for(const signal of data.signals||[]){
     if(!alive)break;
     if(signal.signal_type==='answer'&&current.direction==='outgoing'&&pcRef.current&&!pcRef.current.remoteDescription){
      await pcRef.current.setRemoteDescription(new RTCSessionDescription(signal.payload.sdp));
      setCurrent({...callRef.current,status:'connecting'});
      const queued=pendingIceRef.current.splice(0);for(const candidate of queued){try{await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate))}catch{}}
     }else if(signal.signal_type==='ice'&&signal.payload){
      const peer=pcRef.current;
      if(peer?.remoteDescription){try{await peer.addIceCandidate(new RTCIceCandidate(signal.payload))}catch{}}
      else pendingIceRef.current.push(signal.payload);
     }else if(signal.signal_type==='reject'){await finish(false);setCallError('Otrs lietotājs zvanu noraidīja.')}
     else if(signal.signal_type==='hangup'){await finish(false);setCallError('Saruna ir beigusies.')}
    }
   }catch{}finally{processing=false}
  };
  poll();const timer=setInterval(poll,850);
  const timeout=setTimeout(()=>{if(callRef.current?.direction==='outgoing'&&callRef.current?.status==='calling'){setCallError('Uz zvanu neatbildēja.');finish(true)}},45000);
  return()=>{alive=false;clearInterval(timer);clearTimeout(timeout)};
 },[call?.callId,finish]);
 useEffect(()=>{if(localVideoRef.current&&localStreamRef.current)localVideoRef.current.srcObject=localStreamRef.current},[call,call?.status]);
 useEffect(()=>{
  if(!remoteStream)return;
  if(remoteVideoRef.current){
   remoteVideoRef.current.srcObject=remoteStream;
   remoteVideoRef.current.muted=true;
   const playVideo=()=>remoteVideoRef.current?.play().catch(()=>{});
   playVideo();
   remoteStream.getVideoTracks().forEach(track=>track.addEventListener('unmute',playVideo,{once:true}));
  }
  if(remoteAudioRef.current){remoteAudioRef.current.srcObject=remoteStream;remoteAudioRef.current.play().catch(()=>{})}
 },[remoteStream,call?.mode]);
 const other=call?.other||{display_name:incoming?.display_name||'Savējais',avatar_url:incoming?.avatar_url};
 return <>
  {incoming&&!call&&<div className="sj-call-incoming-shade"><section className="sj-call-incoming"><div className="sj-call-avatar">{other.avatar_url?<img src={other.avatar_url} alt=""/>:<span>{(incoming.display_name||'S').slice(0,1)}</span>}</div><span className="sj-call-eyebrow">IENĀKOŠAIS {incoming.payload?.mode==='video'?'VIDEO':'BALSS'} ZVANS</span><h2>{incoming.display_name}</h2><p>@{incoming.username}</p>{callError&&<p className="sj-call-error" role="alert">{callError}</p>}<div className="sj-call-actions"><button className="sj-call-accept" onClick={acceptCall}><Phone size={18}/> Pieņemt</button><button className="sj-call-decline" onClick={rejectCall}><PhoneOff size={18}/> Noraidīt</button></div></section></div>}
  {call&&<div className="sj-call-shade"><section className={'sj-call-window '+(call.mode==='video'?'video':'audio')}>
   <header><div><span className="sj-call-live-dot"/>{call.status==='calling'?'Zvana…':call.status==='connecting'?'Savieno…':call.status==='connected'?'Savienots':'Saruna'}</div><button onClick={()=>finish(true)} aria-label="Beigt zvanu"><X size={19}/></button></header>
   <audio ref={remoteAudioRef} autoPlay playsInline className="sj-call-audio-output"/><div className="sj-call-stage">
    {call.mode==='video'?<><video ref={remoteVideoRef} className="sj-call-remote-video" autoPlay muted playsInline/><video ref={localVideoRef} className="sj-call-local-video" autoPlay muted playsInline/><div className="sj-call-name">{other.display_name}</div></>:<div className="sj-call-audio-person"><div className="sj-call-avatar">{other.avatar_url?<img src={other.avatar_url} alt=""/>:<span>{(other.display_name||'S').slice(0,1)}</span>}</div><h2>{other.display_name}</h2><p>{call.status==='calling'?'Gaida atbildi…':call.status==='connecting'?'Veido savienojumu…':'Savienots'}</p><Volume2 size={26}/></div>}
   </div>
   {callError&&<div className="sj-call-error">{callError}</div>}
   <footer><button className={muted?'off':''} onClick={toggleMute} title={muted?'Ieslēgt mikrofonu':'Izslēgt mikrofonu'}>{muted?<MicOff/>:<Mic/>}</button>{call.mode==='video'&&<button className={cameraOff?'off':''} onClick={toggleCamera} title={cameraOff?'Ieslēgt kameru':'Izslēgt kameru'}>{cameraOff?<CameraOff/>:<Camera/>}</button>}<button className="hangup" onClick={()=>finish(true)} title="Beigt zvanu"><PhoneOff/></button></footer>
   <small className="sj-call-privacy">Savienojums tiek veidots tieši starp ierīcēm.</small>
  </section></div>}
  {!call&&callError&&<div className="sj-call-toast" role="status">{callError}<button onClick={()=>setCallError('')}><X size={14}/></button></div>}
 </>;
}
