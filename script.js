// ---------- GLOBAL STATE ----------
let products = [];
let filteredProducts = [];
let cart = JSON.parse(localStorage.getItem('cart')) || [];

// ---------- HELPERS ----------
function saveCart() {
  localStorage.setItem('cart', JSON.stringify(cart));
  updateCartCount();
}

function updateCartCount() {
  const el = document.getElementById('cartCount');
  if (!el) return;
  el.textContent = cart.reduce((sum, i) => sum + i.qty, 0);
}

function setUserName() {
  const nameEl = document.getElementById('userName');
  if (!nameEl) return;
  const user = localStorage.getItem('user') || 'Guest';
  nameEl.textContent = user.split('@')[0];
}

// ---------- LOGIN PAGE (index.html) ----------
(function initLogin() {
  const loginForm = document.getElementById('loginForm');
  if (!loginForm) return; // not on login page

  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password')?.value.trim();

    if (!email || !email.includes('@') || !password) {
      alert('Please enter valid email and password');
      return;
    }

    localStorage.setItem('user', email);
    window.location.href = 'products.html';
  });
})();

// ---------- PRODUCTS PAGE (products.html) ----------
function renderProducts(list) {
  const productsContainer = document.getElementById('products');
  if (!productsContainer) return;

  if (!list.length) {
    productsContainer.innerHTML = '<p>No products found.</p>';
    return;
  }

  productsContainer.innerHTML = list.map(p => `
    <div class="product-card">
      <img src="${p.image}" alt="${p.name}">
      <h3>${p.name}</h3>
      <p>$${p.price}</p>
      <button onclick="viewProduct(${p.id})">View</button>
      <button onclick="addToCart(${p.id})">Add to Cart</button>
    </div>
  `).join('');
}

async function loadProducts() {
  const productsContainer = document.getElementById('products');
  if (!productsContainer) return; // not on products page

  try {
    const res = await fetch('products.json');
    products = await res.json();
    filteredProducts = products;
    renderProducts(filteredProducts);
  } catch (err) {
    console.error(err);
    productsContainer.innerHTML = '<p>Failed to load products.</p>';
  }
  updateCartCount();
}

function addToCart(id) {
  const product = products.find(p => p.id === id);
  if (!product) return;

  const cartItem = cart.find(item => item.id === id);
  if (cartItem) cartItem.qty++;
  else cart.push({ ...product, qty: 1 });

  saveCart();
}

function viewProduct(id) {
  window.location.href = `product.html?id=${id}`;
}

// category filter
function filterByCategory(cat) {
  if (!products.length) return;
  if (cat === 'all') {
    filteredProducts = products;
  } else {
    filteredProducts = products.filter(p => p.category === cat);
  }
  renderProducts(filteredProducts);
}

// search
function initSearch() {
  const input = document.getElementById('searchInput');
  const btn = document.getElementById('searchBtn');
  if (!input || !btn) return;

  const doSearch = () => {
    const q = input.value.toLowerCase().trim();
    const base = products; // search on all products
    filteredProducts = base.filter(p =>
      p.name.toLowerCase().includes(q)
    );
    renderProducts(filteredProducts);
  };

  btn.addEventListener('click', doSearch);
  input.addEventListener('keyup', (e) => {
    if (e.key === 'Enter') doSearch();
  });
}

// ---------- PRODUCT DETAIL PAGE (product.html) ----------
async function initProductDetail() {
  if (!window.location.pathname.includes('product.html')) return;

  const detailEl = document.getElementById('product-detail');
  if (!detailEl) return;

  // Ensure products are loaded
  if (!products.length) {
    const res = await fetch('products.json');
    products = await res.json();
  }

  const urlParams = new URLSearchParams(window.location.search);
  const id = urlParams.get('id');
  const product = products.find(p => p.id == id);

  if (!product) {
    detailEl.innerHTML = '<p>Product not found.</p>';
    return;
  }

  detailEl.innerHTML = `
    <img src="${product.image}" alt="${product.name}">
    <div>
      <h1>${product.name}</h1>
      <p class="detail-price">$${product.price}</p>
      <p>${product.desc}</p>
    </div>
  `;

  window.addToCartFromDetail = () => {
    const cartItem = cart.find(item => item.id === product.id);
    if (cartItem) cartItem.qty++;
    else cart.push({ ...product, qty: 1 });
    saveCart();
  };

  updateCartCount();
}

// ---------- CART PAGE (cart.html) ----------
function renderCart() {
  const table = document.getElementById('cartTable');
  const totalEl = document.getElementById('cartTotal');
  if (!table || !totalEl) return; // not on cart page

  if (!cart.length) {
    table.innerHTML = '<tr><td>Cart is empty</td></tr>';
    totalEl.innerHTML = '';
    updateCartCount();
    return;
  }

  table.innerHTML =
    '<tr><th>Product</th><th>Price</th><th>Qty</th><th>Total</th><th></th></tr>' +
    cart.map((item, i) => `
      <tr>
        <td>${item.name}</td>
        <td>$${item.price}</td>
        <td>
          <button onclick="changeQty(${i}, -1)">-</button>
          ${item.qty}
          <button onclick="changeQty(${i}, 1)">+</button>
        </td>
        <td>$${(item.price * item.qty).toFixed(2)}</td>
        <td><button onclick="removeFromCart(${i})">Remove</button></td>
      </tr>
    `).join('');

  const total = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  totalEl.innerHTML = `<h2>Total: $${total.toFixed(2)}</h2>`;
  updateCartCount();
}

function changeQty(index, delta) {
  cart[index].qty += delta;
  if (cart[index].qty <= 0) cart.splice(index, 1);
  saveCart();
  renderCart();
}

function removeFromCart(index) {
  cart.splice(index, 1);
  saveCart();
  renderCart();
}

// ---------- CHECKOUT PAGE (checkout.html) ----------
function initCheckout() {
  const addressForm = document.getElementById('addressForm');
  if (!addressForm) return;

  updateCartCount();

  addressForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const billDetails = document.getElementById('billDetails');

    const total = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
    const tax = total * 0.1;
    const grandTotal = total + tax;

    billDetails.innerHTML = `
      <h2>Order Summary</h2>
      <p>Subtotal: $${total.toFixed(2)}</p>
      <p>Tax (10%): $${tax.toFixed(2)}</p>
      <p><strong>Total: $${grandTotal.toFixed(2)}</strong></p>
      <p>Thank you for your order!</p>
    `;

    localStorage.removeItem('cart');
    cart = [];
    updateCartCount();
  });
}

// ---------- GLOBAL INIT ----------
document.addEventListener('DOMContentLoaded', () => {
  setUserName();
  loadProducts();      // runs only on products page
  initSearch();        // header search
  initProductDetail(); // product page
  renderCart();        // cart page
  initCheckout();      // checkout page
});
