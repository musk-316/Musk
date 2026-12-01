const { createClient } = window.supabase;
const db = createClient(window.MUSK_SUPABASE_URL, window.MUSK_SUPABASE_KEY);
const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[ch]));
const money = value => "PKR " + Number(value || 0).toLocaleString("en-PK");

async function showProduct() {
  const root = document.getElementById("productPage");
  const id = new URLSearchParams(window.location.search).get("id");
  if (!id) {
    root.innerHTML = '<p class="product-page-error">Product not found. <a href="collection.html">Return to collection</a>.</p>';
    return;
  }

  const { data: p, error } = await db.from("products").select("*").eq("id", id).maybeSingle();
  if (error || !p) {
    root.innerHTML = '<p class="product-page-error">We could not load this product. <a href="collection.html">Return to collection</a>.</p>';
    console.error(error);
    return;
  }

  const photos = [p.image_url, ...(Array.isArray(p.extra_images) ? p.extra_images.map(item => typeof item === "string" ? item : item.image_url) : [])].filter(Boolean);
  let activePhoto = 0;
  const main = photos.length
    ? '<div class="product-page-image-area"><figure class="product-page-main-image">' +
      '<img id="selectedProductImage" src="' + esc(photos[0]) + '" alt="' + esc(p.name) + '">' +
      (photos.length > 1
        ? '<button class="product-image-arrow prev" type="button" aria-label="Previous photo">‹</button><button class="product-image-arrow next" type="button" aria-label="Next photo">›</button><span class="product-image-counter" id="productImageCounter">1 / ' + photos.length + '</span>'
        : '') +
      '</figure><div class="product-page-thumbs">' +
      photos.map((url, i) => '<button class="product-page-thumb ' + (i === 0 ? 'active' : '') + '" type="button" data-photo="' + i + '"><img src="' + esc(url) + '" alt="Product photo ' + (i + 1) + '"></button>').join("") +
      '</div></div>'
    : '<div class="product-page-error">Product photo coming soon.</div>';

  root.innerHTML =
    '<div class="product-page-top"><span>THE MUSK COLLECTION</span><a class="back-shop" href="collection.html">← BACK TO COLLECTION</a></div>' +
    '<div class="product-page-layout">' + main +
    '<section class="product-page-info"><p class="eyebrow">PRODUCT DETAILS</p><h1>' + esc(p.name) + '</h1>' +
    '<p class="product-page-category">' + esc(p.category || "MUSK") + (p.product_type === "set" ? ' · SET / BUNDLE' : '') + '</p>' +
    '<p class="product-page-price">' + money(p.price) + '</p>' +
    (p.description ? '<p class="product-page-description">' + esc(p.description) + '</p>' : '') +
    (p.product_type === "set" && p.set_contents ? '<div class="product-page-includes"><strong>WHAT’S INCLUDED</strong><p>' + esc(p.set_contents) + '</p></div>' : '') +
    '<p class="product-page-category">' + photos.length + (photos.length === 1 ? ' PHOTO' : ' PHOTOS') + '</p>' +
    '<button class="product-page-add" type="button">CONTACT TO ORDER</button></section></div>';

  function showPhoto(index) {
    if (!photos.length) return;
    activePhoto = (index + photos.length) % photos.length;
    const image = root.querySelector("#selectedProductImage");
    if (image) image.src = photos[activePhoto];
    const counter = root.querySelector("#productImageCounter");
    if (counter) counter.textContent = (activePhoto + 1) + " / " + photos.length;
    root.querySelectorAll(".product-page-thumb").forEach((thumb, i) => thumb.classList.toggle("active", i === activePhoto));
  }

  root.querySelectorAll("[data-photo]").forEach(button => button.addEventListener("click", () => showPhoto(Number(button.dataset.photo))));
  const previous = root.querySelector(".product-image-arrow.prev");
  const next = root.querySelector(".product-image-arrow.next");
  if (previous) previous.addEventListener("click", () => showPhoto(activePhoto - 1));
  if (next) next.addEventListener("click", () => showPhoto(activePhoto + 1));

  root.querySelector(".product-page-add").addEventListener("click", () => {
    const message = "Hi MUSK, I'm interested in " + p.name + " (" + money(p.price) + ").";
    window.location.href = "https://www.instagram.com/musk/";
  });
}
showProduct();
