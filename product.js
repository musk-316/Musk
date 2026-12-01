const { createClient } = window.supabase;
const db=createClient(window.MUSK_SUPABASE_URL,window.MUSK_SUPABASE_KEY);
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const money=v=>"PKR "+Number(v||0).toLocaleString("en-PK");
const wishKey="musk-wishlist-v1";
const readWish=()=>{try{return JSON.parse(localStorage.getItem(wishKey)||"[]").map(String)}catch{return []}};
let product;
async function showProduct(){
 const root=document.getElementById("productPage"),id=new URLSearchParams(location.search).get("id");
 if(!id){root.innerHTML='<p class="product-page-error">Product not found. <a href="collection.html">Return to collection</a>.</p>';return;}
 const {data:p,error}=await db.from("products").select("*").eq("id",id).maybeSingle();
 if(error||!p){root.innerHTML='<p class="product-page-error">We could not load this product. <a href="collection.html">Return to collection</a>.</p>';return;}
 product=p;
 const photos=[p.image_url,...(Array.isArray(p.extra_images)?p.extra_images.map(x=>typeof x==="string"?x:x.image_url):[])].filter(Boolean);
 let active=0;
 const main=photos.length?'<div class="product-page-image-area"><figure class="product-page-main-image"><img id="selectedProductImage" src="'+esc(photos[0])+'" alt="'+esc(p.name)+'">'+(photos.length>1?'<button class="product-image-arrow prev" type="button" aria-label="Previous photo">‹</button><button class="product-image-arrow next" type="button" aria-label="Next photo">›</button><span class="product-image-counter" id="productImageCounter">1 / '+photos.length+'</span>':'')+'</figure><div class="product-page-thumbs">'+photos.map((u,i)=>'<button class="product-page-thumb '+(!i?'active':'')+'" type="button" data-photo="'+i+'"><img src="'+esc(u)+'" alt="Photo '+(i+1)+'"></button>').join("")+'</div></div>':'<div class="product-page-error">Product photo coming soon.</div>';
 root.innerHTML='<div class="product-page-top"><span>THE MUSK COLLECTION</span><div class="product-page-actions"><a class="back-shop" href="collection.html">← BACK TO COLLECTION</a><a class="back-shop" href="wishlist.html">♡ WISHLIST</a></div></div><div class="product-page-layout">'+main+'<section class="product-page-info"><p class="eyebrow">PRODUCT DETAILS</p><h1>'+esc(p.name)+'</h1><p class="product-page-category">'+esc(p.category||"MUSK")+(p.product_type==="set"?' · SET / BUNDLE':'')+'</p><p class="product-page-price">'+money(p.price)+'</p>'+(p.description?'<p class="product-page-description">'+esc(p.description)+'</p>':'')+(p.product_type==="set"&&p.set_contents?'<div class="product-page-includes"><strong>WHAT’S INCLUDED</strong><p>'+esc(p.set_contents)+'</p></div>':'')+'<p class="product-page-category">'+photos.length+' '+(photos.length===1?'PHOTO':'PHOTOS')+'</p><button class="wishlist-toggle '+(readWish().includes(String(p.id))?'saved':'')+'" id="wishlistToggle" type="button">'+(readWish().includes(String(p.id))?'♥ SAVED TO WISHLIST':'♡ ADD TO WISHLIST')+'</button><button class="product-page-add" id="orderOnInstagram" type="button">ORDER ON INSTAGRAM ↗</button><p class="product-order-note" id="productOrderNote">We’ll copy the product name and open our Instagram DM.</p></section></div><section class="reviews-section"><div class="reviews-heading"><p class="eyebrow">CUSTOMER FEEDBACK</p><h2>Reviews<span>.</span></h2><p>See what customers think about this piece.</p></div><div id="reviewList" class="review-list"><p class="reviews-muted">Loading reviews…</p></div><form id="reviewForm" class="review-form"><h3>Write a review</h3><label for="reviewName">Your name</label><input id="reviewName" maxlength="40" minlength="2" required placeholder="Enter your name"><label for="reviewRating">Your rating</label><select id="reviewRating"><option value="5">★★★★★ — Excellent</option><option value="4">★★★★☆ — Very good</option><option value="3">★★★☆☆ — Good</option><option value="2">★★☆☆☆ — Fair</option><option value="1">★☆☆☆☆ — Poor</option></select><label for="reviewText">Your review</label><textarea id="reviewText" minlength="5" maxlength="1000" required placeholder="Share your experience"></textarea><button class="review-submit" type="submit">SUBMIT REVIEW</button><p id="reviewMessage" class="reviews-muted" aria-live="polite"></p></form></section><section class="more-shop-section" id="moreShop"><p class="reviews-muted">Loading more from MUSK…</p></section>';
 function showPhoto(i){active=(i+photos.length)%photos.length;root.querySelector("#selectedProductImage").src=photos[active];const c=root.querySelector("#productImageCounter");if(c)c.textContent=(active+1)+" / "+photos.length;root.querySelectorAll("[data-photo]").forEach((b,j)=>b.classList.toggle("active",j===active));}
 root.querySelectorAll("[data-photo]").forEach(b=>b.addEventListener("click",()=>showPhoto(Number(b.dataset.photo))));
 const prev=root.querySelector(".product-image-arrow.prev"),next=root.querySelector(".product-image-arrow.next");if(prev)prev.addEventListener("click",()=>showPhoto(active-1));if(next)next.addEventListener("click",()=>showPhoto(active+1));
 root.querySelector("#wishlistToggle").addEventListener("click",()=>{let ids=readWish(),exists=ids.includes(String(p.id));localStorage.setItem(wishKey,JSON.stringify(exists?ids.filter(x=>x!==String(p.id)):[...ids,String(p.id)]));const b=root.querySelector("#wishlistToggle");b.classList.toggle("saved",!exists);b.textContent=exists?"♡ ADD TO WISHLIST":"♥ SAVED TO WISHLIST";});
 root.querySelector("#orderOnInstagram").addEventListener("click",()=>{
  const note=root.querySelector("#productOrderNote");
  const message="Hey! I'd like to order the "+p.name+" from MUSK. Is it available? Please let me know how I can place my order. Thank you!";
  let copied=false;
  // Copy synchronously during the click, before navigating away.
  const field=document.createElement("textarea");
  field.value=message;
  field.setAttribute("readonly","");
  field.style.position="fixed";
  field.style.left="-9999px";
  document.body.appendChild(field);
  field.select();
  try{copied=document.execCommand("copy");}catch{}
  field.remove();
  // Use the modern clipboard API as an additional attempt where permitted.
  if(navigator.clipboard&&navigator.clipboard.writeText){
   navigator.clipboard.writeText(message).then(()=>{note.textContent="Copied: "+message+" — paste it into the Instagram chat.";}).catch(()=>{note.textContent=copied?"Copied: "+message+" — paste it into the Instagram chat.":"Instagram opened. Copy the product name: "+message;});
  }else{
   note.textContent=copied?"Copied: "+message+" — paste it into the Instagram chat.":"Instagram opened. Copy the product name: "+message;
  }
  // Open the DM immediately from the click gesture so popup blockers are less likely to stop it.
  const dmWindow=window.open("https://ig.me/m/siraj_ahmad203","_blank");
  if(dmWindow){dmWindow.opener=null;}
  else{note.textContent="Your browser blocked the Instagram tab. Allow pop-ups, then tap ORDER ON INSTAGRAM again. Product: "+message;}
 });
 root.querySelector("#reviewForm").addEventListener("submit",submitReview);
 const viewer=document.createElement("div");viewer.className="photo-viewer";viewer.id="photoViewer";viewer.innerHTML='<button class="photo-viewer-close" type="button" aria-label="Close photo">×</button><button class="photo-viewer-arrow photo-viewer-prev" type="button" aria-label="Previous photo">‹</button><img class="photo-viewer-image" alt="'+esc(p.name)+'"><button class="photo-viewer-arrow photo-viewer-next" type="button" aria-label="Next photo">›</button><span class="photo-viewer-count"></span>';document.body.appendChild(viewer);
 const viewerImg=viewer.querySelector(".photo-viewer-image");
 function openViewer(){if(!photos.length)return;viewer.classList.add("open");viewerImg.src=photos[active];viewer.querySelector(".photo-viewer-count").textContent=(active+1)+" / "+photos.length;document.body.style.overflow="hidden";}
 function closeViewer(){viewer.classList.remove("open");document.body.style.overflow="";}
 function moveViewer(n){showPhoto(n);viewerImg.src=photos[active];viewer.querySelector(".photo-viewer-count").textContent=(active+1)+" / "+photos.length;}
 root.querySelector("#selectedProductImage").style.cursor="zoom-in";
 root.querySelector("#selectedProductImage").addEventListener("click",openViewer);
 viewer.querySelector(".photo-viewer-close").addEventListener("click",closeViewer);
 viewer.querySelector(".photo-viewer-prev").addEventListener("click",()=>moveViewer(active-1));
 viewer.querySelector(".photo-viewer-next").addEventListener("click",()=>moveViewer(active+1));
 viewer.addEventListener("click",e=>{if(e.target===viewer)closeViewer();});
 document.addEventListener("keydown",e=>{if(!viewer.classList.contains("open"))return;if(e.key==="Escape")closeViewer();if(e.key==="ArrowLeft")moveViewer(active-1);if(e.key==="ArrowRight")moveViewer(active+1);});
 loadReviews();loadMoreShop();
}
async function loadMoreShop(){
 const section=document.getElementById("moreShop");if(!section)return;
 const {data,error}=await db.from("products").select("id,name,price,image_url,category").neq("id",product.id).order("created_at",{ascending:false}).limit(8);
 if(error||!data||!data.length){section.innerHTML='<p class="reviews-muted">More pieces will be added to the shop soon.</p>';return;}
 section.innerHTML='<div class="more-shop-heading"><p class="eyebrow">KEEP EXPLORING</p><h2>More from <span>MUSK.</span></h2><p>Discover more pieces from the collection.</p></div><div class="more-shop-grid">'+data.map(p=>'<a class="more-shop-card" href="product.html?id='+encodeURIComponent(p.id)+'">'+(p.image_url?'<img src="'+esc(p.image_url)+'" alt="'+esc(p.name)+'" loading="lazy">':'<span class="more-shop-placeholder">M</span>')+'<span>'+esc(p.name)+'</span><strong>'+money(p.price)+'</strong></a>').join("")+'</div><a class="more-shop-all" href="collection.html">VIEW THE FULL COLLECTION →</a>';
}
async function loadReviews(){
 const list=document.getElementById("reviewList"),{data,error}=await db.from("product_reviews").select("id,customer_name,rating,review_text,created_at").eq("product_id",product.id).order("created_at",{ascending:false});
 if(error){list.innerHTML='<p class="reviews-muted">Reviews need to be enabled by the store owner. Please run the setup SQL in Supabase.</p>';console.error(error);return;}
 if(!data.length){list.innerHTML='<p class="reviews-muted">No reviews yet. Be the first to review this product.</p>';return;}
 list.innerHTML=data.map(r=>'<article class="review-card"><div class="review-card-top"><strong>'+esc(r.customer_name)+'</strong><span class="review-stars">'+('★'.repeat(r.rating))+('☆'.repeat(5-r.rating))+'</span></div><p>'+esc(r.review_text)+'</p><small>'+new Date(r.created_at).toLocaleDateString()+'</small></article>').join("");
}
async function submitReview(e){
 e.preventDefault();const f=e.currentTarget,m=document.getElementById("reviewMessage"),b=f.querySelector("button[type=submit]");
 const customer_name=document.getElementById("reviewName").value.trim(),rating=Number(document.getElementById("reviewRating").value),review_text=document.getElementById("reviewText").value.trim();
 if(customer_name.length<2||review_text.length<5){m.textContent="Please enter your name and a review of at least 5 characters.";return;}
 b.disabled=true;m.textContent="Submitting…";
 const {error}=await db.from("product_reviews").insert({product_id:product.id,customer_name,rating,review_text});
 b.disabled=false;if(error){m.textContent="Could not submit. Please try again.";console.error(error);return;}
 f.reset();m.textContent="Thank you! Your review has been published.";await loadReviews();
}
showProduct();