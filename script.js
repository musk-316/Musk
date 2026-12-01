const products = [
 {id:1,name:"Essential Everyday Tee",category:"Tees",price:1299,tag:"BESTSELLER"},
 {id:2,name:"Relaxed Fit Hoodie",category:"Hoodies",price:2499,tag:"COMFORT FIT"},
 {id:3,name:"Classic Street Tee",category:"Tees",price:1399,tag:"NEW"},
 {id:4,name:"Everyday Cotton Set",category:"Basics",price:2199,tag:"EASY EVERYDAY"}
];
let cart=[];let activeFilter="All";
const money=n=>"PKR "+n.toLocaleString("en-PK");
function renderProducts(){const grid=document.getElementById("productGrid");grid.innerHTML="";products.filter(p=>activeFilter==="All"||p.category===activeFilter).forEach(p=>{const card=document.createElement("article");card.className="product-card";card.innerHTML=`<div class="product-image"><div class="product-art" aria-label="Product photo will be uploaded"><span>YOUR PRODUCT PHOTO</span></div><span class="tag">${p.tag}</span></div><div class="product-info"><h3>${p.name}</h3><div class="product-meta"><span>${p.category}</span><strong>${money(p.price)}</strong></div><button class="add-button" data-id="${p.id}">ADD TO BAG +</button></div>`;grid.appendChild(card)});grid.querySelectorAll(".add-button").forEach(b=>b.addEventListener("click",()=>addToCart(Number(b.dataset.id))))}
function addToCart(id){const item=cart.find(x=>x.id===id);if(item)item.qty++;else cart.push({id,qty:1});renderCart();openCart()}
function renderCart(){document.getElementById("cartCount").textContent=cart.reduce((s,x)=>s+x.qty,0);const wrap=document.getElementById("cartItems");if(!cart.length){wrap.innerHTML='<p class="empty-cart">Your bag is waiting for something good.</p>'}else{wrap.innerHTML=cart.map(x=>{const p=products.find(y=>y.id===x.id);return `<div class="cart-row"><span>${p.name} × ${x.qty}</span><strong>${money(p.price*x.qty)}</strong><button data-remove="${p.id}">Remove</button></div>`}).join("");wrap.querySelectorAll("[data-remove]").forEach(b=>b.addEventListener("click",()=>{cart=cart.filter(x=>x.id!==Number(b.dataset.remove));renderCart()}))}document.getElementById("cartTotal").textContent=money(cart.reduce((s,x)=>s+products.find(p=>p.id===x.id).price*x.qty,0))}
function openCart(){document.getElementById("cartDrawer").classList.add("open");document.getElementById("cartOverlay").classList.add("show")}
function closeCart(){document.getElementById("cartDrawer").classList.remove("open");document.getElementById("cartOverlay").classList.remove("show")}
document.getElementById("filters").addEventListener("click",e=>{const b=e.target.closest("[data-filter]");if(!b)return;activeFilter=b.dataset.filter;document.querySelectorAll(".filter").forEach(x=>x.classList.toggle("active",x===b));renderProducts()});
document.getElementById("openCart").addEventListener("click",openCart);document.getElementById("closeCart").addEventListener("click",closeCart);document.getElementById("cartOverlay").addEventListener("click",closeCart);
document.getElementById("menuToggle").addEventListener("click",()=>document.getElementById("mainNav").classList.toggle("open"));
document.querySelectorAll("#mainNav a").forEach(a=>a.addEventListener("click",()=>document.getElementById("mainNav").classList.remove("open")));
document.getElementById("newsletterForm").addEventListener("submit",e=>{e.preventDefault();document.getElementById("newsletterMessage").textContent="Thanks! Newsletter signup will work after an email service is connected.";e.target.reset()});
document.getElementById("checkoutButton").addEventListener("click",()=>alert("This is a preview store. We will connect checkout and delivery details before launch."));
renderProducts();renderCart();