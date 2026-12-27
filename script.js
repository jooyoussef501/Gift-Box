const menuBtn = document.getElementById('menuBtn');
const navLinks = document.getElementById('navLinks');
const cartCount = document.getElementById('cartCount');
const toast = document.getElementById('toast');
const themeToggle = document.getElementById('themeToggle');
const orderButton = document.getElementById('orderButton');
const cartModal = document.getElementById('cartModal');
const cartItems = document.getElementById('cartItems');
const closeCart = document.getElementById('closeCart');
const cancelCart = document.getElementById('cancelCart');
const sendWhatsApp = document.getElementById('sendWhatsApp');
const cart = new Map();

menuBtn.addEventListener('click', () => navLinks.classList.toggle('open'));
navLinks.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => navLinks.classList.remove('open'));
});

function getProductName(card) {
  return card.dataset.name || card.querySelector('h3')?.textContent?.trim() || 'منتج Gift Box';
}

function totalQuantity() {
  return [...cart.values()].reduce((sum, quantity) => sum + quantity, 0);
}

function updateCart() {
  const total = totalQuantity();
  cartCount.textContent = total;
  if (orderButton) orderButton.firstChild.textContent = 'طلب ';
  renderCart();
  bindAllProductControls();
}

function renderCart() {
  if (!cartItems) return;
  if (!cart.size) {
    cartItems.innerHTML = '<p class="empty-cart">السلة فارغة</p>';
    sendWhatsApp.disabled = true;
    return;
  }
  sendWhatsApp.disabled = false;
  cartItems.innerHTML = [...cart.entries()].map(([name, quantity]) => `
    <div class="cart-item" data-cart-name="${escapeStoreHtml(name)}">
      <strong>${escapeStoreHtml(name)}</strong>
      <div class="quantity-control">
        <button type="button" data-cart-minus="${escapeStoreHtml(name)}" aria-label="إنقاص">−</button>
        <span>${quantity}</span>
        <button type="button" data-cart-plus="${escapeStoreHtml(name)}" aria-label="زيادة">+</button>
      </div>
    </div>
  `).join('');
}

function setQuantity(card, quantity) {
  const name = getProductName(card);
  if (quantity <= 0) {
    cart.delete(name);
  } else {
    cart.set(name, quantity);
  }
  updateCart();
}

function showToast() {
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 1600);
}

function bindAllProductControls() {
  document.querySelectorAll('.product-card').forEach(card => {
    const name = getProductName(card);
    const action = card.querySelector('.product-info > div');
    const cartSymbol = card.querySelector('.cart-symbol');
    if (cartSymbol && !cartSymbol.dataset.bound) {
      cartSymbol.dataset.bound = 'true';
      cartSymbol.addEventListener('click', () => {
        setQuantity(card, (cart.get(name) || 0) + 1);
        showToast();
      });
    }
    if (!action) return;
    const quantity = cart.get(name) || 0;

    if (quantity > 0) {
      action.innerHTML = `
        <strong>السعر بالتواصل</strong>
        <div class="quantity-control" data-card-actions="${escapeStoreHtml(name)}">
          <button type="button" data-minus="${escapeStoreHtml(name)}" aria-label="إنقاص">−</button>
          <span>${quantity}</span>
          <button type="button" data-plus="${escapeStoreHtml(name)}" aria-label="زيادة">+</button>
        </div>`;
    } else {
      action.innerHTML = `<strong>السعر بالتواصل</strong><button type="button" class="add-cart">أضيفي للسلة</button>`;
      action.querySelector('.add-cart').addEventListener('click', () => {
        setQuantity(card, 1);
        showToast();
      });
    }
  });
}

cartItems?.addEventListener('click', event => {
  const plus = event.target.closest('[data-cart-plus]');
  const minus = event.target.closest('[data-cart-minus]');
  if (plus) {
    cart.set(plus.dataset.cartPlus, (cart.get(plus.dataset.cartPlus) || 0) + 1);
    updateCart();
  }
  if (minus) {
    const name = minus.dataset.cartMinus;
    const quantity = (cart.get(name) || 0) - 1;
    if (quantity > 0) cart.set(name, quantity); else cart.delete(name);
    updateCart();
  }
});

orderButton?.addEventListener('click', () => {
  renderCart();
  cartModal.classList.add('open');
  cartModal.setAttribute('aria-hidden', 'false');
});
closeCart?.addEventListener('click', () => {
  cartModal.classList.remove('open');
  cartModal.setAttribute('aria-hidden', 'true');
});
cancelCart?.addEventListener('click', () => {
  cart.clear();
  updateCart();
  cartModal.classList.remove('open');
});
sendWhatsApp?.addEventListener('click', () => {
  if (!cart.size) return;
  const items = [...cart.entries()].map(([name, quantity]) => `${name} × ${quantity}`).join('\n');
  const message = `مرحبًا Gift Box، أريد طلب:\n${items}`;
  window.open(`https://wa.me/201208707847?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
});

document.addEventListener('click', event => {
  const plus = event.target.closest('[data-plus]');
  const minus = event.target.closest('[data-minus]');
  if (plus) {
    const card = plus.closest('.product-card');
    setQuantity(card, (cart.get(getProductName(card)) || 0) + 1);
  }
  if (minus) {
    const card = minus.closest('.product-card');
    setQuantity(card, (cart.get(getProductName(card)) || 0) - 1);
  }
});

if (localStorage.getItem('giftbox-theme') === 'dark') document.body.classList.add('dark');
if (themeToggle) {
  themeToggle.addEventListener('click', () => {
    document.body.classList.toggle('dark');
    const isDark = document.body.classList.contains('dark');
    localStorage.setItem('giftbox-theme', isDark ? 'dark' : 'light');
  });
}

async function loadPublishedProducts() {
  const config = window.SUPABASE_CONFIG;
  const grid = document.getElementById('productGrid');
  if (!grid || !window.supabase || !config || config.url.includes('YOUR-PROJECT')) {
    bindAllProductControls();
    return;
  }

  const supabase = window.supabase.createClient(config.url, config.anonKey);
  const { data, error } = await supabase.from('products').select('*').eq('status', 'public').order('created_at', { ascending: false });
  if (error || !data?.length) {
    bindAllProductControls();
    return;
  }

  data.forEach(product => {
    const name = String(product.name || '').trim();
    if (!name) return;
    const alreadyExists = [...grid.querySelectorAll('.product-card')]
      .some(card => card.dataset.name === name);
    if (alreadyExists) return;

    grid.insertAdjacentHTML('beforeend', `
      <article class="product-card" data-name="${escapeStoreHtml(name)}">
        <div class="product-image">
          ${product.image_url ? `<img src="${escapeStoreHtml(product.image_url)}" alt="${escapeStoreHtml(name)}">` : ''}
          <button class="cart-symbol" aria-label="أضيفي للسلة">🛒</button>
        </div>
        <div class="product-info">
          <p>منتج Gift Box</p>
          <h3>${escapeStoreHtml(name)}</h3>
          <div><strong>السعر بالتواصل</strong><button type="button" class="add-cart">أضيفي للسلة</button></div>
        </div>
      </article>
    `);
  });

  bindAllProductControls();
}

function escapeStoreHtml(value) {
  return String(value || '').replace(/[&<>'"]/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', "'":"&#39;", '"':'&quot;' })[char]);
}

loadPublishedProducts();
updateCart();
