const { createClient }=window.supabase;
const db=createClient(window.MUSK_SUPABASE_URL,window.MUSK_SUPABASE_KEY);
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const money=v=>"PKR "+Number(v||0).toLocaleString("en-PK"),wishKey="musk-wishlist-v1";
const getWish=()=>{try{return JSON.parse(localStorage.getItem(wishKey)||"[]").map(String)}catch{return []}};
let allProducts=[],selectedCategory="All";
async function loadCollection(){const grid=document.getElementById("collectionGrid"),{data,error}=await db.from("products").select("*").order("created_at",{ascending:false});if(error){grid.innerHTML='<p class="collection-empty">The collection could not load. Please refresh.</p>';return;}allProducts=data||[];renderCollection();}
function renderCollection(){
 const grid=document.getElementById("collectionGrid"),visible=allProducts.filter(p=>selectedCategory==="All"||p.category===selectedCategory);
 if(!visible.length){grid.innerHTML='<p class="collection-empty">No products in this category yet.</p>';return;}
 grid.innerHTML=visible.map(p=>{const image=p.image_url?'<img src="'+esc(p.image_url)+'" alt="'+esc(p.name)+'" loading="lazy">':'<div class="product-art"><span>PHOTO COMING SOON</span></div>',saved=getWish().includes(String(p.id));return '<article class="collection-card"><div class="collection-card-image" data-open="'+p.id+'">'+image+'<button class="collection-heart '+(saved?'saved':'')+'" type="button" data-wish="'+p.id+'">'+(saved?'♥':'♡')+'</button></div><div class="collection-card-info" data-open="'+p.id+'"><p class="collection-card-category">'+esc(p.category||"MUSK")+(p.product_type==="set"?" · SET":"")+'</p><h2>'+esc(p.name)+'</h2><p class="collection-card-price">'+money(p.price)+'</p><span class="collection-card-link">VIEW PRODUCT DETAILS ↗</span></div></article>';}).join("");
 grid.querySelectorAll("[data-open]").forEach(el=>el.addEventListener("click",()=>location.href="product.html?id="+encodeURIComponent(el.dataset.open)));
 grid.querySelectorAll("[data-wish]").forEach(b=>b.addEventListener("click",e=>{e.stopPropagation();const id=String(b.dataset.wish),ids=getWish(),next=ids.includes(id)?ids.filter(x=>x!==id):[...ids,id];localStorage.setItem(wishKey,JSON.stringify(next));b.classList.toggle("saved",next.includes(id));b.textContent=next.includes(id)?"♥":"♡";}));
}
document.getElementById("collectionFilters").addEventListener("click",e=>{const b=e.target.closest("[data-filter]");if(!b)return;selectedCategory=b.dataset.filter;document.querySelectorAll(".collection-filter").forEach(x=>x.classList.toggle("active",x===b));renderCollection();});
loadCollection();