const CACHE_NAME="musk-offline-v1";
const CORE=[
 "./","./index.html","./collection.html","./product.html","./wishlist.html",
 "./style.css","./script.js","./collection.js","./product.js","./wishlist.js",
 "./supabase-config.js","./musk-logo.jpg","./manifest.webmanifest","./offline.html"
];
self.addEventListener("install",event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE_NAME);
  await Promise.all(CORE.map(async path=>{try{await cache.add(path)}catch(error){console.warn("MUSK cache skipped:",path)}}));
  await self.skipWaiting();
 })());
});
self.addEventListener("activate",event=>{
 event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(key=>key.startsWith("musk-offline-")&&key!==CACHE_NAME).map(key=>caches.delete(key)));
  await self.clients.claim();
 })());
});
self.addEventListener("fetch",event=>{
 const request=event.request;
 if(request.method!=="GET") return;
 const url=new URL(request.url);
 const sameOrigin=url.origin===self.location.origin;
 const supabaseRead=(url.hostname.endsWith(".supabase.co")&&
  (url.pathname.includes("/rest/v1/")||url.pathname.includes("/storage/v1/object/public/"))&&
  !url.pathname.includes("/auth/")&&!url.pathname.includes("/functions/"));
 if(!sameOrigin&&!supabaseRead) return;
 if(sameOrigin&&url.pathname.includes("/admin")) return;
 if(request.mode==="navigate"){
  event.respondWith((async()=>{
   try{
    const response=await fetch(request);
    if(response.ok){const cache=await caches.open(CACHE_NAME);cache.put(request,response.clone());}
    return response;
   }catch(error){
    const cached=await caches.match(request)||await caches.match("./index.html");
    return cached||await caches.match("./offline.html");
   }
  })());
  return;
 }
 if(supabaseRead){
  event.respondWith((async()=>{
   const cache=await caches.open(CACHE_NAME);
   try{
    const response=await fetch(request);
    if(response.ok) await cache.put(request,response.clone());
    return response;
   }catch(error){return await cache.match(request)||new Response(JSON.stringify({message:"You are offline. Connect to the internet to refresh MUSK data."}),{status:503,headers:{"Content-Type":"application/json"}});}
  })());
  return;
 }
 if(sameOrigin){
  event.respondWith((async()=>{
   const cache=await caches.open(CACHE_NAME);
   const cached=await cache.match(request);
   if(cached) return cached;
   try{const response=await fetch(request);if(response.ok)cache.put(request,response.clone());return response;}
   catch(error){return cached||Response.error();}
  })());
 }
});
