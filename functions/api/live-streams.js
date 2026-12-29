const json = (body, status=200) => Response.json(body,{status,headers:{'cache-control':'public, max-age=60, s-maxage=180','x-content-type-options':'nosniff'}});
async function twitchStreams(env) {
  if (!env.TWITCH_CLIENT_ID || !env.TWITCH_CLIENT_SECRET) return [];
  const tokenRes = await fetch('https://id.twitch.tv/oauth2/token',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:env.TWITCH_CLIENT_ID,client_secret:env.TWITCH_CLIENT_SECRET,grant_type:'client_credentials'})});
  if (!tokenRes.ok) return [];
  const token = await tokenRes.json();
  const response = await fetch('https://api.twitch.tv/helix/streams?first=100',{headers:{'Client-ID':env.TWITCH_CLIENT_ID,'Authorization':'Bearer '+token.access_token}});
  if (!response.ok) return [];
  const data = await response.json();
  return (data.data||[]).map(s=>({id:'twitch:'+s.id,platform:'twitch',title:s.user_name,description:s.title,game:s.game_name,viewers:s.viewer_count,url:'https://www.twitch.tv/'+s.user_login,imageUrl:(s.thumbnail_url||'').replace('{width}','640').replace('{height}','360')}));
}
async function youtubeStreams(env) {
  if (!env.YOUTUBE_API_KEY) return [];
  const params = new URLSearchParams({part:'snippet',type:'video',eventType:'live',q:'gaming OR gameplay OR game',maxResults:'50',key:env.YOUTUBE_API_KEY});
  const response = await fetch('https://www.googleapis.com/youtube/v3/search?'+params);
  if (!response.ok) return [];
  const data = await response.json();
  return (data.items||[]).map(s=>({id:'youtube:'+s.id.videoId,platform:'youtube',title:s.snippet.channelTitle,description:s.snippet.title,game:'Gaming',viewers:null,url:'https://www.youtube.com/watch?v='+s.id.videoId,imageUrl:s.snippet.thumbnails?.high?.url||s.snippet.thumbnails?.medium?.url})).filter(s=>s.url&&s.imageUrl);
}
export async function onRequestGet({request,env}) {
  const platform = new URL(request.url).searchParams.get('platform')||'visi';
  if (!['visi','twitch','youtube','tiktok'].includes(platform)) return json({error:'Nezināma platforma.'},400);
  const configured={twitch:!!(env.TWITCH_CLIENT_ID&&env.TWITCH_CLIENT_SECRET),youtube:!!env.YOUTUBE_API_KEY,tiktok:false};
  try {
    const [twitch,youtube]=await Promise.all([configured.twitch?twitchStreams(env):[],configured.youtube?youtubeStreams(env):[]]);
    let streams=[...twitch,...youtube].filter(s=>s.imageUrl&&s.url);
    if(platform!=='visi') streams=streams.filter(s=>s.platform===platform);
    streams.sort((a,b)=>(b.viewers||0)-(a.viewers||0));
    return json({streams,configured,updatedAt:new Date().toISOString(),note:'TikTok publisko LIVE straumju vispārēja meklēšana nav pieejama ar atvērtu publisku API.'});
  } catch { return json({error:'Neizdevās iegūt tiešraižu sarakstu no platformu API.'},502); }
}
