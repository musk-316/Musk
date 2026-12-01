const { createClient } = window.supabase;
const db = createClient(window.MUSK_SUPABASE_URL, window.MUSK_SUPABASE_KEY);
const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[ch]));
const money = value => "PKR " + Number(value || 0).toLocaleString("en-PK");
let allProducts = [];
let selectedCategory = "All";
async function loadCollection(){
 const grid=document.getElementById("collectionGrid");
 const {data,error}=await db.from("products").select("*").order("created_at",{ascending:false});
 if(error){grid.innerHTML='<p class="collection-empty">The collection could not load right now. Please refresh.</p>';console.error(error);return;}
 allProducts=data||[];renderCollection();
}
function renderCollection(){
 const grid=document.getElementById("collectionGrid");
 const visible=allProducts.filter(p=>selectedCategory==="All"||p.category===selectedCategory);
 if(!visible.length){grid.innerHTML='<p class="collection-empty">No products in this category yet.</p>';return;}
 grid.innerHTML=visible.map(p=>{
 const image=p.image_url?'<img src="'+esc(p.image_url)+'" alt="'+esc(p.name)+'" loading="lazy">':'<div class="product-art"><span>PHOTO COMING SOON</span></div>';
 return '<article class="collection-card" data-product="'+Number(p.id)+'"><div class="collection-card-image">'+image+'</div><div class="collection-card-info"><p class="collection-card-category">'+esc(p.category||"MUSK")+(p.product_type==="set"?" · SET":"")+'</p><h2>'+esc(p.name)+'</h2><p class="collection-card-price">'+money(p.price)+'</p><span class="collection-card-link">VIEW PRODUCT DETAILS ↗</span></div></article>';
 }).join("");
 grid.querySelectorAll("[data-product]").forEach(card=>card.addEventListener("click",()=>{window.location.href="product.html?id="+encodeURIComponent(card.dataset.product);}));
}
document.getElementById("collectionFilters").addEventListener("click",event=>{
 const button=event.target.closest("[data-filter]");if(!button)return;
 selectedCategory=button.dataset.filter;
 document.querySelectorAll(".collection-filter").forEach(b=>b.classList.toggle("active",b===button));
 renderCollection();
});
loadCollection();