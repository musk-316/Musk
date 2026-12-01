(() => {
  const { createClient } = window.supabase;
  const db = createClient(window.MUSK_SUPABASE_URL, window.MUSK_SUPABASE_KEY);
  const $ = id => document.getElementById(id);
  let currentUser = null;
  let products = [];

  const message = (id, text) => { $(id).textContent = text || ""; };
  const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, ch => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[ch]));
  const money = value => "PKR " + Number(value || 0).toLocaleString("en-PK");

  async function checkAdmin(user) {
    const { data, error } = await db.from("admin_users").select("email").eq("email", user.email).maybeSingle();
    if (error) throw error;
    return Boolean(data);
  }

  async function showDashboard(user) {
    currentUser = user;
    $("loginPanel").classList.add("hidden");
    $("dashboard").classList.remove("hidden");
    $("signedInAs").textContent = "Signed in as " + user.email;
    await loadProducts();
  }

  async function loadProducts() {
    $("adminProducts").innerHTML = '<p class="muted">Loading products…</p>';
    const { data, error } = await db.from("products").select("*").order("created_at", { ascending:false });
    if (error) {
      $("adminProducts").textContent = error.message;
      return;
    }
    products = data || [];
    renderProducts();
  }

  function renderProducts() {
    const host = $("adminProducts");
    if (!products.length) {
      host.innerHTML = '<p class="muted">No products yet. Add your first product using the form.</p>';
      return;
    }
    host.innerHTML = products.map(p => `
      <article class="admin-product">
        ${p.image_url ? `<img src="${escapeHTML(p.image_url)}" alt="">` : '<div class="no-photo">NO PHOTO</div>'}
        <div><h3>${escapeHTML(p.name)}</h3><p>${escapeHTML(p.category)} · ${money(p.price)}</p><p>${escapeHTML(p.tag || p.description || "")}</p></div>
        <div class="product-actions"><button type="button" data-edit="${p.id}">EDIT</button><button type="button" class="delete-button" data-delete="${p.id}">DELETE</button></div>
      </article>`).join("");
    host.querySelectorAll("[data-edit]").forEach(button => button.addEventListener("click", () => editProduct(Number(button.dataset.edit))));
    host.querySelectorAll("[data-delete]").forEach(button => button.addEventListener("click", () => deleteProduct(Number(button.dataset.delete))));
  }

  function renderExistingExtraImages(p) {
    const host = $("existingExtraImages");
    const photos = p && Array.isArray(p.extra_images) ? p.extra_images : [];
    if (!photos.length) { host.innerHTML = ""; return; }
    host.innerHTML = '<p class="hint">Current extra photos — tick any photo you want to remove when you save.</p>' + photos.map((photo, index) => {
      const url = typeof photo === "string" ? photo : photo.image_url;
      return '<label class="existing-photo"><img src="' + escapeHTML(url || "") + '" alt="Extra photo ' + (index + 1) + '"><span><input type="checkbox" data-remove-extra="' + index + '"> Remove photo ' + (index + 1) + '</span></label>';
    }).join("");
  }

  function resetForm() {
    $("productForm").reset();
    $("existingExtraImages").innerHTML = "";
    $("productId").value = "";
    $("editorTitle").textContent = "Add a product";
    $("saveProductButton").textContent = "SAVE PRODUCT";
    $("cancelEditButton").classList.add("hidden");
    message("productMessage", "");
  }

  function editProduct(id) {
    const p = products.find(item => item.id === id);
    if (!p) return;
    $("productId").value = p.id;
    $("productName").value = p.name;
    $("productPrice").value = p.price;
    $("productCategory").value = p.category;
    $("productTag").value = p.tag || "";
    $("productType").value = p.product_type || "single";
    $("setContents").value = p.set_contents || "";
    $("productDescription").value = p.description || "";
    $("productImage").value = "";
    $("extraImages").value = "";
    renderExistingExtraImages(p);
    $("editorTitle").textContent = "Edit product";
    $("saveProductButton").textContent = "UPDATE PRODUCT";
    $("cancelEditButton").classList.remove("hidden");
    window.scrollTo({ top:0, behavior:"smooth" });
  }

  async function uploadImage(file) {
    const safeName = file.name.toLowerCase().replace(/[^a-z0-9.-]/g, "-");
    const path = Date.now() + "-" + safeName;
    const { error } = await db.storage.from("musk-products").upload(path, file, { upsert:false, contentType:file.type });
    if (error) throw error;
    const { data } = db.storage.from("musk-products").getPublicUrl(path);
    return { image_url:data.publicUrl, image_path:path };
  }

  $("loginForm").addEventListener("submit", async event => {
    event.preventDefault();
    message("loginMessage", "Signing in…");
    const { data, error } = await db.auth.signInWithPassword({ email:$("loginEmail").value.trim(), password:$("loginPassword").value });
    if (error) { message("loginMessage", error.message); return; }
    try {
      if (!(await checkAdmin(data.user))) {
        await db.auth.signOut();
        message("loginMessage", "This account is not on the MUSK admin list. Ask the project owner to add its email in Supabase.");
        return;
      }
      message("loginMessage", "");
      await showDashboard(data.user);
    } catch (err) {
      message("loginMessage", err.message);
    }
  });

  $("productForm").addEventListener("submit", async event => {
    event.preventDefault();
    const save = $("saveProductButton");
    save.disabled = true;
    message("productMessage", "Saving product…");
    try {
      const id = $("productId").value;
      const existing = products.find(p => p.id === Number(id));
      const payload = {
        name:$("productName").value.trim(),
        product_type:$("productType").value,
        set_contents:$("setContents").value.trim(),
        category:$("productCategory").value,
        price:Number($("productPrice").value),
        tag:$("productTag").value.trim(),
        description:$("productDescription").value.trim()
      };
      const file = $("productImage").files[0];
      const extraFiles = Array.from($("extraImages").files || []);
      if (file) Object.assign(payload, await uploadImage(file));
      const previousExtra = existing && Array.isArray(existing.extra_images) ? existing.extra_images : [];
      const removeIndexes = new Set(Array.from(document.querySelectorAll("[data-remove-extra]:checked")).map(input => Number(input.dataset.removeExtra)));
      const removedExtra = previousExtra.filter((photo, index) => removeIndexes.has(index));
      const keptExtra = previousExtra.filter((photo, index) => !removeIndexes.has(index));
      const uploadedExtra = extraFiles.length ? await Promise.all(extraFiles.map(uploadImage)) : [];
      if (id || extraFiles.length) payload.extra_images = [...keptExtra, ...uploadedExtra];
      if (id) {
        const { error } = await db.from("products").update(payload).eq("id", Number(id));
        if (error) throw error;
        const oldPaths = removedExtra.map(photo => typeof photo === "object" ? photo.image_path : null).filter(Boolean);
        if (file && existing?.image_path) oldPaths.push(existing.image_path);
        if (oldPaths.length) await db.storage.from("musk-products").remove(oldPaths);
      } else {
        const { error } = await db.from("products").insert(payload);
        if (error) throw error;
      }
      resetForm();
      message("productMessage", "Product saved successfully.");
      await loadProducts();
    } catch (err) {
      message("productMessage", err.message);
    } finally {
      save.disabled = false;
    }
  });

  async function deleteProduct(id) {
    const p = products.find(item => item.id === id);
    if (!p || !window.confirm("Delete " + p.name + "?")) return;
    const { error } = await db.from("products").delete().eq("id", id);
    if (error) { window.alert(error.message); return; }
    if (p.image_path) await db.storage.from("musk-products").remove([p.image_path]);
    await loadProducts();
  }

  $("cancelEditButton").addEventListener("click", resetForm);
  $("refreshButton").addEventListener("click", loadProducts);
  $("signOutButton").addEventListener("click", async () => {
    await db.auth.signOut();
    currentUser = null;
    $("dashboard").classList.add("hidden");
    $("loginPanel").classList.remove("hidden");
    $("loginForm").reset();
    message("loginMessage", "Signed out.");
    resetForm();
  });

  db.auth.getSession().then(async ({ data }) => {
    if (!data.session) return;
    try {
      if (await checkAdmin(data.session.user)) await showDashboard(data.session.user);
      else await db.auth.signOut();
    } catch (err) {
      message("loginMessage", err.message);
    }
  });
})();
