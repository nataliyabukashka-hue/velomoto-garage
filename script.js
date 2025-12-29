"use strict";

/* ========= Helpers ========= */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

function formatUAH(value) {
  const n = Number(value) || 0;
  return n.toLocaleString("uk-UA");
}

function getParam(name) {
  const url = new URL(window.location.href);
  return url.searchParams.get(name);
}

/* ========= Data ========= */
const PRODUCTS = [
  { id: "bike_cityride_28", type: "bike", title: 'CityRide 28"', meta: "міський • легка рама • комфорт", price: 12900 },
  { id: "bike_trailfox_29", type: "bike", title: 'TrailFox 29"', meta: "гірський • амортизація • дискові гальма", price: 18500 },
  { id: "bike_adventure_250", type: "bike", title: "Adventure 250", meta: "подорожі • багажник • захист", price: 39500 },

  { id: "moto_motostreet_200", type: "moto", title: "MotoStreet 200", meta: "місто • економний • маневрений", price: 64000 },
  { id: "moto_enduro_250", type: "moto", title: "Enduro 250", meta: "бездоріжжя • витривалість • підвіска", price: 98000 },

  { id: "gear_helmet_safepro", type: "gear", title: "Шолом SafePro", meta: "ECE • візор • вентиляція", price: 3999 },
  { id: "gear_light_nightbeam", type: "gear", title: "Світло NightBeam", meta: "USB • 400 лм • комплект", price: 1299 }
];

/* Промо-логіка: “Акція тижня” додає шолом за зниженою ціною */
const PROMO = {
  productId: "gear_helmet_safepro",
  promoPrice: 3499
};

/* ========= Theme ========= */
function loadTheme() {
  const saved = localStorage.getItem("vm_theme");
  if (saved === "light" || saved === "dark") document.body.setAttribute("data-theme", saved);
  else document.body.setAttribute("data-theme", "dark");
}

function toggleTheme() {
  const cur = document.body.getAttribute("data-theme") === "light" ? "light" : "dark";
  const next = cur === "light" ? "dark" : "light";
  document.body.setAttribute("data-theme", next);
  localStorage.setItem("vm_theme", next);
}

/* ========= Footer year ========= */
function setYear() {
  const el = $("[data-year]");
  if (el) el.textContent = String(new Date().getFullYear());
}

/* ========= Burger ========= */
function bindBurger() {
  const burger = $(".burger");
  const nav = $("#siteNav");
  if (!burger || !nav) return;

  burger.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    burger.setAttribute("aria-expanded", open ? "true" : "false");
  });

  // close on link click (mobile)
  $$(".nav-link", nav).forEach(a => {
    a.addEventListener("click", () => {
      if (window.matchMedia("(max-width: 740px)").matches) {
        nav.classList.remove("is-open");
        burger.setAttribute("aria-expanded", "false");
      }
    });
  });
}

/* ========= Tips ========= */
const TIPS = [
  "Шолом має бути першим апгрейдом. Завжди.",
  "Тиск у шинах = легкість ходу + контроль. Перевіряй раз на тиждень.",
  "Ланцюг любить чистоту: протерти + змастити — 5 хвилин.",
  "Для міста: світло спереду і ззаду навіть удень — це безпека.",
  "Під себе: висота сідла вирішує комфорт на 80%."
];

function bindTips() {
  const box = $("[data-tip-box]");
  const btn = $("[data-tip-next]");
  if (!box || !btn) return;

  btn.addEventListener("click", () => {
    const next = TIPS[Math.floor(Math.random() * TIPS.length)];
    box.textContent = next;
  });
}

/* ========= Cart storage ========= */
const CART_KEY = "vm_cart_v2";

function loadCart() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    if (!raw) return {};

    const obj = JSON.parse(raw);
    if (!obj || typeof obj !== "object") return {};

    // Валідація: залишаємо тільки товари, які є в PRODUCTS
    const validIds = new Set(PRODUCTS.map(p => p.id));
    const cleaned = {};
    for (const [id, qty] of Object.entries(obj)) {
      if (!validIds.has(id)) continue;
      const q = Number(qty);
      if (Number.isFinite(q) && q > 0) cleaned[id] = Math.min(99, Math.floor(q));
    }

    // Якщо було сміття — перезаписати чисте
    if (JSON.stringify(cleaned) !== JSON.stringify(obj)) saveCart(cleaned);

    return cleaned;
  } catch {
    return {};
  }
}

function saveCart(cartObj) {
  localStorage.setItem(CART_KEY, JSON.stringify(cartObj));
}

function cartCount(cartObj) {
  return Object.values(cartObj).reduce((a, b) => a + (Number(b) || 0), 0);
}

function getProduct(id) {
  return PRODUCTS.find(p => p.id === id) || null;
}

/* ========= Cart UI ========= */
let CART = {};

function updateCartBadge() {
  const badge = $("[data-cart-count]");
  if (!badge) return;
  badge.textContent = String(cartCount(CART));
}

function calcItemPrice(p) {
  // промо-ціна тільки для шолома SafePro, якщо він доданий через промо
  // реалізація проста: якщо товар = PROMO.productId, то ціна = PROMO.promoPrice (щоб було видно “акція працює”)
  if (p.id === PROMO.productId) return PROMO.promoPrice;
  return p.price;
}

function calcTotal() {
  let sum = 0;
  for (const [id, qty] of Object.entries(CART)) {
    const p = getProduct(id);
    if (!p) continue;
    sum += calcItemPrice(p) * qty;
  }
  return sum;
}

function renderCart() {
  const list = $("[data-cart-list]");
  const totalEl = $("[data-cart-total]");
  if (!list || !totalEl) return;

  list.innerHTML = "";

  const ids = Object.keys(CART);
  if (ids.length === 0) {
    list.innerHTML = `<div class="muted">Кошик порожній. Додай щось із каталогу 😊</div>`;
  } else {
    for (const id of ids) {
      const p = getProduct(id);
      if (!p) continue;

      const qty = CART[id];
      const price = calcItemPrice(p);

      const item = document.createElement("div");
      item.className = "cart-item";
      item.innerHTML = `
        <div>
          <strong>${p.title}</strong>
          <div class="muted">${p.meta}</div>
          <div class="muted">Ціна: ${formatUAH(price)} грн</div>
        </div>
        <div class="qty" aria-label="Кількість">
          <button type="button" data-qty-minus data-id="${p.id}" aria-label="Зменшити">−</button>
          <span>${qty}</span>
          <button type="button" data-qty-plus data-id="${p.id}" aria-label="Збільшити">+</button>
        </div>
      `;
      list.appendChild(item);
    }
  }

  totalEl.textContent = `${formatUAH(calcTotal())} грн`;
  updateCartBadge();
}

function addToCart(id, amount = 1) {
  const p = getProduct(id);
  if (!p) return;

  const cur = Number(CART[id] || 0);
  CART[id] = Math.min(99, cur + amount);
  saveCart(CART);
  renderCart();
}

function setQty(id, qty) {
  const q = Number(qty);
  if (!Number.isFinite(q) || q <= 0) {
    delete CART[id];
  } else {
    CART[id] = Math.min(99, Math.floor(q));
  }
  saveCart(CART);
  renderCart();
}

/* ========= Cart modal open/close + scroll lock ========= */
function lockBody(locked) {
  document.documentElement.style.overflow = locked ? "hidden" : "";
  document.body.style.overflow = locked ? "hidden" : "";
}

function openCart() {
  const modal = $("[data-cart-modal]");
  if (!modal) return;

  modal.hidden = false;
  modal.setAttribute("aria-hidden", "false");
  lockBody(true);

  renderCart();

  // фокус для доступності
  const closeBtn = $("[data-cart-close]", modal);
  if (closeBtn) closeBtn.focus();
}

function closeCart() {
  const modal = $("[data-cart-modal]");
  if (!modal) return;

  modal.hidden = true;
  modal.setAttribute("aria-hidden", "true");
  lockBody(false);
}

function bindCart() {
  const openBtn = $("[data-cart-open]");
  const modal = $("[data-cart-modal]");
  if (openBtn) openBtn.addEventListener("click", openCart);

  if (modal) {
    // закриття
    $$("[data-cart-close]", modal).forEach(btn => btn.addEventListener("click", closeCart));

    // клики по +/-
    modal.addEventListener("click", (e) => {
      const t = e.target;

      if (t && t.matches("[data-qty-minus]")) {
        const id = t.getAttribute("data-id");
        setQty(id, (CART[id] || 0) - 1);
      }

      if (t && t.matches("[data-qty-plus]")) {
        const id = t.getAttribute("data-id");
        setQty(id, (CART[id] || 0) + 1);
      }
    });

    // ESC
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !modal.hidden) closeCart();
    });
  }
}

/* ========= Promo ========= */
function bindPromo() {
  const btns = $$("[data-promo-add]");
  if (!btns.length) return;

  btns.forEach(btn => {
    btn.addEventListener("click", () => {
      addToCart(PROMO.productId, 1);
      openCart();
    });
  });
}

/* ========= Catalog ========= */
function renderCatalog(filterType) {
  const grid = $("[data-catalog-grid]");
  if (!grid) return;

  const items = PRODUCTS.filter(p => filterType === "all" ? true : p.type === filterType);

  grid.innerHTML = items.map(p => {
    const price = (p.id === PROMO.productId) ? PROMO.promoPrice : p.price;
    const badge = (p.id === PROMO.productId) ? `<span class="muted">Акційна ціна 🎉</span>` : `<span class="muted">&nbsp;</span>`;
    return `
      <article class="product">
        <h2>${p.title}</h2>
        <div class="meta">${p.meta}</div>
        <div class="price">${formatUAH(price)} грн</div>
        ${badge}
        <button class="btn primary small" type="button" data-add="${p.id}">Додати</button>
      </article>
    `;
  }).join("");

  // кнопки "Додати"
  $$("[data-add]", grid).forEach(btn => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-add");
      addToCart(id, 1);
    });
  });
}

function setActiveFilterChip(type) {
  const chips = $$("[data-filter]");
  chips.forEach(c => c.classList.toggle("is-on", c.getAttribute("data-filter") === type));
}

function bindCatalog() {
  const grid = $("[data-catalog-grid]");
  if (!grid) return;

  // тип з URL (?type=bike)
  const urlType = getParam("type");
  let current = "all";
  if (urlType === "bike" || urlType === "moto" || urlType === "gear") current = urlType;

  setActiveFilterChip(current);
  renderCatalog(current);

  // перемикання фільтрів
  $$("[data-filter]").forEach(btn => {
    btn.addEventListener("click", () => {
      const t = btn.getAttribute("data-filter");
      current = (t === "bike" || t === "moto" || t === "gear") ? t : "all";
      setActiveFilterChip(current);
      renderCatalog(current);
    });
  });
}

/* ========= Checkout ========= */
function bindCheckout() {
  $$("[data-checkout-form]").forEach(form => {
    form.addEventListener("submit", (e) => {
      e.preventDefault();

      // якщо кошик порожній — підказка
      if (Object.keys(CART).length === 0) {
        alert("Кошик порожній 🙂 Додай товар у каталозі.");
        return;
      }

      // “оформлення” (демо)
      alert("Замовлення прийнято ✅ (демо)\nДякуємо! Ми з вами зв’яжемось.");
      CART = {};
      saveCart(CART);
      renderCart();
      closeCart();
    });
  });
}

/* ========= Login (демо) ========= */
function bindLogin() {
  const form = $("[data-login-form]");
  if (!form) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    // нічого вводити не потрібно — просто “успіх”
    localStorage.setItem("vm_logged_in_demo", "1");
    alert("Вхід успішний ✅ (демо)");
    window.location.href = "index.html";
  });
}

/* ========= Theme button ========= */
function bindTheme() {
  const btn = $("[data-theme-toggle]");
  if (!btn) return;
  btn.addEventListener("click", toggleTheme);
}

/* ========= Init ========= */
(function init() {
  loadTheme();
  setYear();

  CART = loadCart();
  updateCartBadge();

  bindTheme();
  bindBurger();
  bindTips();
  bindPromo();
  bindCart();
  bindCatalog();
  bindCheckout();
  bindLogin();
})();
