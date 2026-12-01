const { createClient } = window.supabase;
const db = createClient(window.MUSK_SUPABASE_URL, window.MUSK_SUPABASE_KEY);
let products = [];
let cart = [];
let activeFilter = "All";
const money = n => "PKR " + Number(n || 0).toLocaleString("en-PK");
const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, ch => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[ch]));

async function loadProducts() {
  const grid = document.getElementById("productGrid");
  grid.innerHTML = '<p class="empty-cart">Loading the collection…</p>';
  const { data, error } = await db.from("products").select("*").order("created_at", { ascending:false });
  if (error) {
    grid.innerHTML = '<p class="empty-cart">Our collection is getting ready. Please check back soon.</p>';
    console.error("MUSK products:", error.message);
    return;
  }
  products = data || [];
  renderProducts();
  renderCart();
}

function renderProducts() {
  const grid = document.getElementById("productGrid");
  grid.innerHTML = "";
  const visible = products.filter(p => activeFilter === "All" || p.category === activeFilter);
  if (!visible.length) {
    grid.innerHTML = '<p class="empty-cart">New pieces are coming soon. Check back shortly.</p>';
    return;
  }
  visible.forEach(p => {
    const card = document.createElement("article");
    card.className = "product-card";
    const image = p.image_url
      ? '<img class="product-photo" src="' + escapeHTML(p.image_url) + '" alt="' + escapeHTML(p.name) + '" loading="lazy">'
      : '<div class="product-art"><span>PHOTO COMING SOON</span></div>';
    card.innerHTML = '<div class="product-image">' + image + (p.tag ? '<span class="tag">' + escapeHTML(p.tag) + '</span>' : '') + '</div>' +
      '<div class="product-info"><h3>' + escapeHTML(p.name) + '</h3>' +
      '<div class="product-meta"><span>' + escapeHTML(p.category) + '</span><strong>' + money(p.price) + '</strong></div>' +
      (p.product_type === "set" ? '<p class="product-description"><strong>SET:</strong> ' + escapeHTML(p.set_contents || "Bundle") + '</p>' : '') +
      (p.description ? '<p class="product-description">' + escapeHTML(p.description) + '</p>' : '') +
      '<button class="gallery-button" data-gallery="' + Number(p.id) + '">VIEW PHOTOS (' + (1 + (Array.isArray(p.extra_images) ? p.extra_images.length : 0)) + ')</button>' +
      '<button class="add-button" data-id="' + Number(p.id) + '">ADD TO BAG +</button></div>';
    grid.appendChild(card);
  });
  grid.querySelectorAll(".add-button").forEach(button => button.addEventListener("click", () => addToCart(Number(button.dataset.id))));
  grid.querySelectorAll(".gallery-button").forEach(button => button.addEventListener("click", () => openGallery(Number(button.dataset.gallery))));
}

function openGallery(id) {
  const p = products.find(item => Number(item.id) === id);
  if (!p) return;
  const photos = [p.image_url, ...(Array.isArray(p.extra_images) ? p.extra_images.map(item => typeof item === "string" ? item : item.image_url) : [])].filter(Boolean);
  if (!photos.length) return;
  let modal = document.getElementById("productGalleryModal");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "productGalleryModal";
    modal.className = "gallery-modal";
    modal.innerHTML = '<div class="gallery-dialog"><button class="gallery-close" aria-label="Close">×</button><h3 class="gallery-title"></h3><div class="gallery-stage"><button class="gallery-prev" aria-label="Previous">‹</button><img class="gallery-main" alt=""><button class="gallery-next" aria-label="Next">›</button></div><div class="gallery-thumbs"></div></div>';
    document.body.appendChild(modal);
    modal.querySelector(".gallery-close").addEventListener("click", () => modal.classList.remove("open"));
    modal.addEventListener("click", event => { if (event.target === modal) modal.classList.remove("open"); });
  }
  let active = 0;
  const main = modal.querySelector(".gallery-main");
  const thumbs = modal.querySelector(".gallery-thumbs");
  const paint = () => {
    main.src = photos[active];
    modal.querySelector(".gallery-title").textContent = p.name + " · " + (active + 1) + " / " + photos.length;
    thumbs.innerHTML = photos.map((url,i) => '<button class="gallery-thumb ' + (i === active ? 'active' : '') + '" data-index="' + i + '"><img src="' + escapeHTML(url) + '" alt="Photo ' + (i+1) + '"></button>').join("");
    thumbs.querySelectorAll("button").forEach(btn => btn.addEventListener("click", () => { active = Number(btn.dataset.index); paint(); }));
  };
  modal.querySelector(".gallery-prev").onclick = () => { active = (active + photos.length - 1) % photos.length; paint(); };
  modal.querySelector(".gallery-next").onclick = () => { active = (active + 1) % photos.length; paint(); };
  paint();
  modal.classList.add("open");
}

function addToCart(id) {
  const product = products.find(p => Number(p.id) === id);
  if (!product) return;
  const item = cart.find(x => x.id === id);
  if (item) item.qty++;
  else cart.push({ id, qty:1 });
  renderCart();
  openCart();
}

function renderCart() {
  document.getElementById("cartCount").textContent = cart.reduce((sum, item) => sum + item.qty, 0);
  const wrap = document.getElementById("cartItems");
  const validCart = cart.filter(item => products.some(p => Number(p.id) === item.id));
  cart = validCart;
  if (!cart.length) {
    wrap.innerHTML = '<p class="empty-cart">Your bag is waiting for something good.</p>';
  } else {
    wrap.innerHTML = cart.map(item => {
      const p = products.find(product => Number(product.id) === item.id);
      return '<div class="cart-row"><span>' + escapeHTML(p.name) + ' × ' + item.qty + '</span><strong>' + money(p.price * item.qty) + '</strong><button data-remove="' + item.id + '">Remove</button></div>';
    }).join("");
    wrap.querySelectorAll("[data-remove]").forEach(button => button.addEventListener("click", () => {
      cart = cart.filter(item => item.id !== Number(button.dataset.remove));
      renderCart();
    }));
  }
  document.getElementById("cartTotal").textContent = money(cart.reduce((sum, item) => {
    const p = products.find(product => Number(product.id) === item.id);
    return sum + (p ? Number(p.price) * item.qty : 0);
  }, 0));
}

function openCart() {
  document.getElementById("cartDrawer").classList.add("open");
  document.getElementById("cartOverlay").classList.add("show");
}
function closeCart() {
  document.getElementById("cartDrawer").classList.remove("open");
  document.getElementById("cartOverlay").classList.remove("show");
}

document.getElementById("filters").addEventListener("click", event => {
  const button = event.target.closest("[data-filter]");
  if (!button) return;
  activeFilter = button.dataset.filter;
  document.querySelectorAll(".filter").forEach(item => item.classList.toggle("active", item === button));
  renderProducts();
});
document.getElementById("openCart").addEventListener("click", openCart);
document.getElementById("closeCart").addEventListener("click", closeCart);
document.getElementById("cartOverlay").addEventListener("click", closeCart);
document.getElementById("menuToggle").addEventListener("click", () => document.getElementById("mainNav").classList.toggle("open"));
document.querySelectorAll("#mainNav a").forEach(link => link.addEventListener("click", () => document.getElementById("mainNav").classList.remove("open")));
document.getElementById("newsletterForm").addEventListener("submit", event => {
  event.preventDefault();
  document.getElementById("newsletterMessage").textContent = "Thanks! Newsletter signup will be available soon.";
  event.target.reset();
});
document.getElementById("checkoutButton").addEventListener("click", () => alert("Online checkout is not connected yet. Contact MUSK to place an order."));
loadProducts();
