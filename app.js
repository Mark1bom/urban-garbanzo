/**
 * FireMarket — учебный маркетплейс (товары: сосиски и колбасные изделия)
 * Стек: Pure HTML / CSS / JS (ES6+) + Firebase SDK (Modular v9+ through CDN)
 * Хостинг: GitHub Pages
 */

// ─────────────────────────────────────────────────────────────
//  1. ИНИЦИАЛИЗАЦИЯ FIREBASE
// ─────────────────────────────────────────────────────────────
// Замените placeholder-значения на своё firebaseConfig
// {
//   apiKey: "YOUR_API_KEY",
//   authDomain: "YOUR_PROJECT.firebaseapp.com",
//   projectId: "YOUR_PROJECT_ID",
//   storageBucket: "YOUR_PROJECT.appspot.com",
//   messagingSenderId: "YOUR_SENDER_ID",
//   appId: "YOUR_APP_ID"
// }

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInAnonymously,
  onAuthStateChanged,
  signOut,
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import {
  getFirestore,
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc,
  query,
  where,
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// ─────────────────────────────────────────────────────────────
//  2. STATE
// ─────────────────────────────────────────────────────────────
let user = null;
let cart = [];

// ─────────────────────────────────────────────────────────────
//  3. ЭЛЕМЕНТЫ
// ─────────────────────────────────────────────────────────────
const $ = (sel) => document.querySelector(sel);

const views = {
  catalog: $("#view-catalog"),
  cart: $("#view-cart"),
  shop: $("#view-shop"),
  auth: $("#view-auth"),
};

// ─────────────────────────────────────────────────────────────
//  4. РОУТИНГ
// ─────────────────────────────────────────────────────────────
function route(name) {
  // Без авторизации — запрещён личный магазин
  if (name === "shop" && !user) {
    name = "auth";
  }
  Object.values(views).forEach((v) => (v.hidden = true));
  views[name].hidden = false;

  switch (name) {
    case "catalog":
      loadProducts();
      break;
    case "cart":
      renderCart();
      break;
    case "shop":
      loadMyProducts();
      break;
    case "auth":
      createAuthTabs();
      break;
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// Обработчики навигации
document.querySelectorAll(".nav-link[data-route]").forEach((link) => {
  link.addEventListener("click", (e) => {
    e.preventDefault();
    route(link.dataset.route);
  });
});

// Выход
$("#btn-logout").addEventListener("click", async () => {
  await signOut(auth);
  user = null;
  route("auth");
  alert("Вы вышли из аккаунта");
});

// ─────────────────────────────────────────────────────────────
//  5. АВТОРИЗАЦИЯ
// ─────────────────────────────────────────────────────────────
onAuthStateChanged(auth, async (currentUser) => {
  user = currentUser;
  $("#btn-logout").style.display = user ? "inline-block" : "none";
  if (user) {
    route("catalog");
  } else {
    route("auth");
  }
});

// Вкладки входа/регистрации
function createAuthTabs() {
  $("#tab-login").classList.toggle("active", !$("#register-form").classList.contains("hidden"));
  $("#tab-register").classList.toggle("active", $("#register-form").classList.contains("hidden"));
}

// Переключение между вкладками
$("#switch-auth").addEventListener("click", (e) => {
  e.preventDefault();
  const loginVisible = !$("#login-form").classList.contains("hidden");
  $("#login-form").classList.toggle("hidden", !loginVisible);
  $("#register-form").classList.toggle("hidden", loginVisible);
  createAuthTabs();
});

$("#tab-login").addEventListener("click", () => {
  $("#login-form").classList.remove("hidden");
  $("#register-form").classList.add("hidden");
  createAuthTabs();
});

$("#tab-register").addEventListener("click", () => {
  $("#register-form").classList.remove("hidden");
  $("#login-form").classList.add("hidden");
  createAuthTabs();
});

// ── Регистрация ──
$("#register-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = $("#reg-email").value.trim();
  const password = $("#reg-password").value;

  try {
    await createUserWithEmailAndPassword(auth, email, password);
    alert("Регистрация прошла успешно!");
    route("catalog");
  } catch (err) {
    alert(err.message);
  }
});

// ── Вход ──
$("#login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = $("#login-email").value.trim();
  const password = $("#login-password").value;

  try {
    await signInWithEmailAndPassword(auth, email, password);
    alert("Добро пожаловать!");
    route("catalog");
  } catch (err) {
    alert(err.message);
  }
});

// ── Гость (Anonymous) ──
$("#btn-anonymous").addEventListener("click", async () => {
  try {
    await signInAnonymously(auth);
    alert("Добро пожаловать!");
    route("catalog");
  } catch (err) {
    alert(err.message);
  }
});

// ─────────────────────────────────────────────────────────────
//  6. КАТАЛОГ (loadProducts + render)
// ─────────────────────────────────────────────────────────────
async function loadProducts() {
  try {
    const qry = query(collection(db, "products"));
    const snap = await getDocs(qry);
    const products = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

    // Фильтр по категории
    const category = $("#category-filter").value;
    const filtered = category
      ? products.filter((p) => p.category === category)
      : products;

    renderProductGrid(filtered, products);
  } catch (err) {
    console.error("Ошибка загрузки товаров:", err);
    $("#catalog-grid").innerHTML =
      '<p class="empty-cart">Не удалось загрузить товары. Проверьте firebaseConfig.</p>';
  }
}

function renderProductGrid(filtered, allProducts) {
  const grid = $("#catalog-grid");
  if (!filtered.length) {
    grid.innerHTML = '<p class="empty-cart">Товары не найдены.</p>';
    return;
  }

  grid.innerHTML = "";

  filtered.forEach((p) => {
    // Fallback для отсутствующего изображения
    const image =
      p.image && p.image.trim() !== ""
        ? p.image
        : "https://via.placeholder.com/400x300/1a1a1a/ff8c00?text=No+photo";

    const card = document.createElement("article");
    card.className = "product-card";

    card.innerHTML = `
      <img class="product-img" src="${image}" alt="${escapeHtml(p.name)}" loading="lazy" />
      <div class="product-info">
        <span class="product-category">${escapeHtml(p.category || "Другое")}</span>
        <h3 class="product-name">${escapeHtml(p.name)}</h3>
        <p class="product-seller">Продавец: ${escapeHtml(p.sellerName || "Неизвестно")}</p>
        <div class="product-price">${formatPrice(p.price)}</div>
        <button class="btn-add-cart" data-id="${p.id}">В корзину</button>
      </div>
    `;

    // Кнопка "Просмотр" → модальное окно
    card.querySelector(".btn-add-cart").addEventListener("click", (e) => {
      e.stopPropagation();
      openProductModal(p.id);
    });

    grid.appendChild(card);
  });

  // Делегирование кликов по кнопке "В корзину"
  grid.querySelectorAll(".btn-add-cart").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      addToCart(btn.dataset.id);
      alert("Товар добавлен в корзину!");
    });
  });
}

// ─────────────────────────────────────────────────────────────
//  7. МОДАЛЬНОЕ ОКНО: ПРОСМОТР ТОВАРА
// ─────────────────────────────────────────────────────────────
let currentModalProductId = null;

async function openProductModal(productId) {
  try {
    const qry = query(collection(db, "products"));
    const snap = await getDocs(qry);
    let product = null;
    snap.docs.forEach((d) => {
      if (d.id === productId) product = { id: d.id, ...d.data() };
    });

    if (!product) return;

    currentModalProductId = productId;

    $("#modal-image").src =
      product.image && product.image.trim() !== ""
        ? product.image
        : "https://via.placeholder.com/400x300/1a1a1a/ff8c00?text=No+photo";
    $("#modal-image").alt = product.name;

    $("#modal-name").textContent = product.name;
    $("#modal-seller").textContent = "Продавец: " + (product.sellerName || "Неизвестно");
    $("#modal-price").textContent = formatPrice(product.price);
    $("#modal-category").textContent =
      "Категория: " + (product.category || "Другое");

    $("#product-modal").hidden = false;
  } catch (err) {
    console.error("Ошибка модалки:", err);
    alert("Не удалось загрузить товар.");
  }
}

// Закрытие модалки
$("#modal-close").addEventListener("click", () => {
  $("#product-modal").hidden = true;
});
$("#modal-cancel").addEventListener("click", () => {
  $("#product-modal").hidden = true;
});

// Закрытие по клику на оверлей
$("#product-modal").addEventListener("click", (e) => {
  if (e.target === $("#product-modal")[0]) {
    $("#product-modal").hidden = true;
  }
});

// ─────────────────────────────────────────────────────────────
//  8. КОРЗИНА
// ─────────────────────────────────────────────────────────────
function addToCart(productId) {
  getDocs(collection(db, "products")).then((snap) => {
    let product = null;
    snap.docs.forEach((d) => {
      if (d.id === productId) product = { id: d.id, ...d.data() };
    });
    if (!product) return;

    cart.push(product);
    renderCart();
  }).catch((err) => {
    console.error("Ошибка корзины:", err);
  });
}

function renderCart() {
  const list = $("#cart-list");
  const totalEl = $("#cart-total");

  const emptyMsg = list.querySelector(".empty-cart");

  if (cart.length === 0) {
    list.innerHTML = '<p class="empty-cart">В корзине пока нет товаров.</p>';
    totalEl.textContent = "0.00 ₽";
    $("#checkout-btn").style.display = "none";
  } else {
    if (emptyMsg) emptyMsg.remove();

    let total = 0;
    list.innerHTML = "";

    cart.forEach((item, index) => {
      const row = document.createElement("div");
      row.className = "cart-item";
      row.innerHTML = `
        <img class="cart-item-img" src="${item.image || 'https://via.placeholder.com/60x60/1a1a1a/ff8c00?text='+encodeURIComponent(item.name.slice(0,10))}" alt="" />
        <div class="cart-item-info">
          <span class="cart-item-name">${escapeHtml(item.name)}</span>
          <span class="cart-item-seller">${escapeHtml(item.sellerName || "")}</span>
        </div>
        <div class="cart-item-price">${formatPrice(item.price)}</div>
        <button class="btn-remove" data-index="${index}">✕</button>
      `;
      list.appendChild(row);
      total += parseFloat(item.price);
    });

    totalEl.textContent = formatPrice(total);
    $("#checkout-btn").style.display = "inline-block";
  }

  $("#cart-count").textContent = cart.length;
}

// Оформление заказа
$("#checkout-btn").addEventListener("click", () => {
  if (cart.length === 0) {
    alert("Корзина пуста");
    return;
  }
  $("#checkout-modal").hidden = false;
});

$("#checkout-close").addEventListener("click", () => {
  $("#checkout-modal").hidden = true;
});

// Закрытие по клику на оверлей
$("#checkout-modal").addEventListener("click", (e) => {
  if (e.target === $("#checkout-modal")[0]) {
    $("#checkout-modal").hidden = true;
  }
});

// Отправка заказа в Firestore
$("#checkout-form").addEventListener("submit", async (e) => {
  e.preventDefault();

  if (cart.length === 0) {
    alert("Корзина пуста");
    return;
  }

  const recipient = $("#co-recipient").value.trim();
  const city = $("#co-city").value.trim();
  const address = $("#co-address").value.trim();
  const phone = $("#co-phone").value.trim();

  if (!recipient || !city || !address || !phone) {
    alert("Заполните все поля заказа");
    return;
  }

  const cartData = {
    items: cart.map((i) => ({
      name: i.name,
      price: i.price,
      sellerName: i.sellerName,
      category: i.category,
    })),
    total: cart.reduce((sum, i) => sum + parseFloat(i.price), 0),
    recipient,
    city,
    address,
    phone,
    timestamp: new Date().toISOString(),
    buyerId: user ? user.uid : null,
    buyerEmail: user ? user.email : null,
  };

  try {
    await addDoc(collection(db, "orders"), cartData);
    alert("Заказ оформлен!");
    cart = [];
    renderCart();
    $("#checkout-modal").hidden = true;
  } catch (err) {
    console.error("Ошибка оформления:", err);
    alert("Не удалось оформить заказ. Проверьте коннект к Firestore.");
  }
});

// Удаление товара из корзины
$("#cart-list").addEventListener("click", (e) => {
  if (e.target.classList.contains("btn-remove")) {
    const index = parseInt(e.target.dataset.index, 10);
    cart.splice(index, 1);
    renderCart();
  }
});

// ─────────────────────────────────────────────────────────────
//  9. МОЙ МАГАЗИН (CRUD)
// ─────────────────────────────────────────────────────────────
async function loadMyProducts() {
  if (!user) {
    $("#my-products").innerHTML =
      '<p class="empty-cart">Войдите в аккаунт, чтобы управлять магазином.</p>';
    return;
  }

  try {
    const qry = query(collection(db, "products"), where("sellerId", "==", user.uid));
    const snap = await getDocs(qry);
    const myProducts = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

    renderProductGrid(myProducts, myProducts);
  } catch (err) {
    console.error("Ошибка загрузки товаров:", err);
    $("#my-products").innerHTML = '<p class="empty-cart">Не удалось загрузить товары.</p>';
  }
}

// Добавление товара
$("#product-form").addEventListener("submit", async (e) => {
  e.preventDefault();

  const name = $("#p-name").value.trim();
  const price = parseFloat($("#p-price").value);
  const image = $("#p-image").value.trim();
  const category = $("#p-category").value;

  // Валидация формы
  if (!name || !price || price <= 0 || !category) {
    alert("Поля заполнены некорректно");
    return;
  }

  try {
    await addDoc(collection(db, "products"), {
      name,
      price,
      image: image || "https://via.placeholder.com/400x300/1a1a1a/ff8c00?text=No+photo",
      sellerId: user.uid,
      sellerName: user.email || "Гость",
      category,
      createdAt: new Date().toISOString(),
    });

    alert("Товар добавлен");
    $("#product-form").reset();
    loadMyProducts();
  } catch (err) {
    console.error("Ошибка добавления товара:", err);
    alert("Ошибка: " + err.message);
  }
});

// Удаление товара (только владелец!)
$("#my-products").addEventListener("click", async (e) => {
  if (e.target.classList.contains("btn-delete-product")) {
    const productId = e.target.dataset.id;
    const ok = confirm("Удалить этот товар?");
    if (!ok) return;

    // Проверка: только владелец может удалить
    const qry = query(collection(db, "products"), where("sellerId", "==", user.uid));
    const snap = await getDocs(qry);
    const found = snap.docs.some((d) => d.id === productId);

    if (!found) {
      alert("Вы не можете удалить этот товар");
      return;
    }

    try {
      await deleteDoc(doc(db, "products", productId));
      alert("Товар удалён");
      loadMyProducts();
    } catch (err) {
      console.error("Ошибка удаления:", err);
      alert("Ошибка удаления товара");
    }
  }
});

// ─────────────────────────────────────────────────────────────
//  10. ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
// ─────────────────────────────────────────────────────────────
function formatPrice(price) {
  return new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "RUB",
  }).format(parseFloat(price));
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// ─────────────────────────────────────────────────────────────
//  11. ЗАПУСК
// ─────────────────────────────────────────────────────────────
route("catalog");
