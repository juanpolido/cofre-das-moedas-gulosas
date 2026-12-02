/* Service worker do Cofre das Moedas Gulosas: guarda tudo no aparelho para jogar sem internet. */
const VERSION='cofre-1db51572df';
const CORE=["./", "index.html", "manifest.webmanifest", "icons/apple-touch-icon.png", "icons/favicon-32.png", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "fonts/AtkinsonHyperlegible-400.woff2", "fonts/AtkinsonHyperlegible-700.woff2", "fonts/PressStart2P-400.woff2", "audio/acerto_1.mp3", "audio/acerto_2.mp3", "audio/acerto_3.mp3", "audio/acerto_4.mp3", "audio/acerto_5.mp3", "audio/acerto_6.mp3", "audio/acerto_7.mp3", "audio/acerto_8.mp3", "audio/bau.mp3", "audio/boas_vindas.mp3", "audio/compra.mp3", "audio/compra_2.mp3", "audio/dica_1.mp3", "audio/erro_1.mp3", "audio/erro_2.mp3", "audio/erro_3.mp3", "audio/erro_4.mp3", "audio/erro_5.mp3", "audio/erro_6.mp3", "audio/fim_ok.mp3", "audio/fim_ok_2.mp3", "audio/fim_ok_3.mp3", "audio/fim_pouco.mp3", "audio/fim_tempo.mp3", "audio/fim_zero.mp3", "audio/intro_2.mp3", "audio/intro_3.mp3", "audio/intro_4.mp3", "audio/intro_5.mp3", "audio/intro_6.mp3", "audio/missao_cie.mp3", "audio/missao_cie_2.mp3", "audio/missao_his.mp3", "audio/missao_his_2.mp3", "audio/missao_mat.mp3", "audio/missao_mat_2.mp3", "audio/missao_por.mp3", "audio/missao_por_2.mp3", "audio/missao_rapido.mp3", "audio/missao_rapido_2.mp3", "audio/missao_rev.mp3", "audio/missao_rev_2.mp3", "audio/musica_fundo.mp3", "audio/nivel.mp3", "audio/pausa.mp3", "audio/sequencia.mp3", "audio/sequencia_2.mp3", "audio/vale.mp3", "audio/volta_1.mp3", "audio/volta_2.mp3", "audio/volta_3.mp3", "audio/volta_4.mp3"];

self.addEventListener('install',function(e){
  e.waitUntil(caches.open(VERSION).then(function(c){return c.addAll(CORE);}).then(function(){if(!self.registration.active)return self.skipWaiting();}));
});
self.addEventListener('message',function(e){if(e.data==='SKIP_WAITING')self.skipWaiting();});
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k!==VERSION;}).map(function(k){return caches.delete(k);}));}).then(function(){return self.clients.claim();}));
});

/* Safari só toca áudio se a resposta vier em pedaços (206). Aqui montamos o pedaço a partir do arquivo guardado. */
function rangeFrom(cached,req){
  const m=/bytes=(\d*)-(\d*)/.exec(req.headers.get('range')||'');
  if(!m)return Promise.resolve(cached);
  return cached.arrayBuffer().then(function(buf){
    const size=buf.byteLength;
    let start=m[1]===''?0:parseInt(m[1],10);
    let end=m[2]===''?size-1:parseInt(m[2],10);
    if(m[1]===''&&m[2]!==''){start=Math.max(0,size-parseInt(m[2],10));end=size-1;}
    if(isNaN(start)||start>=size)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});
    end=Math.min(end,size-1);
    return new Response(buf.slice(start,end+1),{status:206,statusText:'Partial Content',headers:{
      'Content-Type':cached.headers.get('Content-Type')||'audio/mpeg',
      'Content-Length':String(end-start+1),
      'Content-Range':'bytes '+start+'-'+end+'/'+size,
      'Accept-Ranges':'bytes'}});
  });
}

self.addEventListener('fetch',function(e){
  const req=e.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.origin!==location.origin)return;
  if(url.pathname.endsWith('version.json')){e.respondWith(fetch(req,{cache:'no-store'}).catch(function(){return new Response('{}',{status:503});}));return;}
  e.respondWith((async function(){
    const cache=await caches.open(VERSION);
    let hit=await cache.match(req,{ignoreSearch:true});
    if(!hit&&req.mode==='navigate')hit=await cache.match('index.html');
    if(hit){return req.headers.has('range')?rangeFrom(hit,req):hit;}
    try{
      const res=await fetch(req);
      if(res&&res.ok&&res.status===200&&!req.headers.has('range'))cache.put(req,res.clone());
      return res;
    }catch(err){
      if(req.mode==='navigate'){const idx=await cache.match('index.html');if(idx)return idx;}
      return new Response('Sem internet e este arquivo ainda não foi guardado.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
    }
  })());
});
