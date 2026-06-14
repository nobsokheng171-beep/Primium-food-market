// ===== FRESHBITE FOOD ECOMMERCE - MAIN APP =====

// ---- State Management ----
const state = {
  cart: JSON.parse(localStorage.getItem('freshbite_cart') || '[]'),
  wishlist: JSON.parse(localStorage.getItem('freshbite_wishlist') || '[]'),
  currentPage: 'home',
  currentProduct: null,
  heroSlide: 0,
  heroTimer: null,
  shopFilters: {
    category: 'all',
    minPrice: 0,
    maxPrice: 200,
    sort: 'default',
    search: '',
  },
};

// ---- Save to localStorage ----
function saveCart() {
  localStorage.setItem('freshbite_cart', JSON.stringify(state.cart));
  updateCartBadge();
}
function saveWishlist() {
  localStorage.setItem('freshbite_wishlist', JSON.stringify(state.wishlist));
}

// ---- Cart Functions ----
function addToCart(productId, qty = 1) {
  const product = PRODUCTS.find(p => p.id === productId);
  if (!product) return;
  const existing = state.cart.find(item => item.id === productId);
  if (existing) {
    existing.qty += qty;
  } else {
    state.cart.push({ id: productId, qty });
  }
  saveCart();
  showToast(`🛒 ${product.name} added to cart!`, 'success');
  updateCartDrawer();
}

function removeFromCart(productId) {
  state.cart = state.cart.filter(item => item.id !== productId);
  saveCart();
  updateCartDrawer();
  if (state.currentPage === 'cart') renderCartPage();
  if (state.currentPage === 'checkout') renderCheckoutPage();
}

function updateCartQty(productId, qty) {
  const item = state.cart.find(i => i.id === productId);
  if (!item) return;
  if (qty <= 0) { removeFromCart(productId); return; }
  item.qty = qty;
  saveCart();
  updateCartDrawer();
  if (state.currentPage === 'cart') renderCartPage();
}

function getCartTotal() {
  return state.cart.reduce((sum, item) => {
    const product = PRODUCTS.find(p => p.id === item.id);
    return sum + (product ? product.price * item.qty : 0);
  }, 0);
}

function getCartCount() {
  return state.cart.reduce((sum, item) => sum + item.qty, 0);
}

function updateCartBadge() {
  const count = getCartCount();
  document.querySelectorAll('.cart-count').forEach(el => {
    el.textContent = count;
    el.style.display = count > 0 ? 'flex' : 'none';
  });
}

// ---- Wishlist Functions ----
function toggleWishlist(productId) {
  const idx = state.wishlist.indexOf(productId);
  if (idx === -1) {
    state.wishlist.push(productId);
    showToast('❤️ Added to wishlist!', 'success');
  } else {
    state.wishlist.splice(idx, 1);
    showToast('💔 Removed from wishlist', 'error');
  }
  saveWishlist();
  document.querySelectorAll(`[data-wishlist="${productId}"]`).forEach(btn => {
    btn.classList.toggle('active', state.wishlist.includes(productId));
    btn.textContent = state.wishlist.includes(productId) ? '❤️' : '🤍';
  });
}

// ---- Toast Notifications ----
function showToast(message, type = 'default') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <span class="toast-icon">${type === 'success' ? '✅' : type === 'error' ? '❌' : 'ℹ️'}</span>
    <span class="toast-text">${message}</span>
    <span class="toast-close" onclick="this.parentElement.remove()">✕</span>
  `;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3500);
}

// ---- Cart Drawer ----
function openCartDrawer() {
  document.getElementById('cart-drawer').classList.add('open');
  document.getElementById('cart-drawer-overlay').classList.add('open');
  updateCartDrawer();
}
function closeCartDrawer() {
  document.getElementById('cart-drawer').classList.remove('open');
  document.getElementById('cart-drawer-overlay').classList.remove('open');
}
function updateCartDrawer() {
  const container = document.getElementById('drawer-items');
  const total = document.getElementById('drawer-total-amount');
  if (!container) return;
  if (state.cart.length === 0) {
    container.innerHTML = `
      <div class="drawer-empty">
        <div class="icon">🛒</div>
        <p>Your cart is empty</p>
      </div>
    `;
  } else {
    container.innerHTML = state.cart.map(item => {
      const p = PRODUCTS.find(pr => pr.id === item.id);
      if (!p) return '';
      return `
        <div class="drawer-item">
          <img src="${p.image}" alt="${p.name}" onerror="this.src='https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=200&q=80'">
          <div class="drawer-item-info">
            <div class="drawer-item-name">${p.name}</div>
            <div class="drawer-item-price">$${p.price.toFixed(2)}</div>
            <div class="drawer-item-qty">
              <button onclick="updateCartQty(${p.id}, ${item.qty - 1})">−</button>
              <span>${item.qty}</span>
              <button onclick="updateCartQty(${p.id}, ${item.qty + 1})">+</button>
            </div>
          </div>
          <span class="drawer-item-remove" onclick="removeFromCart(${p.id})">🗑️</span>
        </div>
      `;
    }).join('');
  }
  if (total) total.textContent = `$${getCartTotal().toFixed(2)}`;
}

// ---- Page Navigation ----
function navigateTo(page, productId = null) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const target = document.getElementById(`page-${page}`);
  if (target) target.classList.add('active');
  state.currentPage = page;
  document.querySelectorAll('.nav-links a, .mobile-menu a').forEach(a => {
    a.classList.toggle('active', a.dataset.page === page);
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });
  closeCartDrawer();
  if (page === 'shop') renderShopPage();
  if (page === 'product' && productId) {
    state.currentProduct = productId;
    renderProductDetail(productId);
  }
  if (page === 'cart') renderCartPage();
  if (page === 'checkout') renderCheckoutPage();
  if (page === 'about') renderAboutPage();
}

// ---- Hero Slider ----
function initHeroSlider() {
  const slides = document.querySelectorAll('.hero-slide');
  const dots = document.querySelectorAll('.hero-dot');
  const counter = document.getElementById('hero-current');
  function goToSlide(idx) {
    slides.forEach(s => s.classList.remove('active'));
    dots.forEach(d => d.classList.remove('active'));
    state.heroSlide = (idx + HERO_SLIDES.length) % HERO_SLIDES.length;
    slides[state.heroSlide].classList.add('active');
    if (dots[state.heroSlide]) dots[state.heroSlide].classList.add('active');
    if (counter) counter.textContent = String(state.heroSlide + 1).padStart(2, '0');
  }
  document.getElementById('hero-prev')?.addEventListener('click', () => {
    clearInterval(state.heroTimer);
    goToSlide(state.heroSlide - 1);
    state.heroTimer = setInterval(() => goToSlide(state.heroSlide + 1), 5000);
  });
  document.getElementById('hero-next')?.addEventListener('click', () => {
    clearInterval(state.heroTimer);
    goToSlide(state.heroSlide + 1);
    state.heroTimer = setInterval(() => goToSlide(state.heroSlide + 1), 5000);
  });
  dots.forEach((dot, i) => dot.addEventListener('click', () => {
    clearInterval(state.heroTimer);
    goToSlide(i);
    state.heroTimer = setInterval(() => goToSlide(state.heroSlide + 1), 5000);
  }));
  state.heroTimer = setInterval(() => goToSlide(state.heroSlide + 1), 5000);
}

// ---- Navbar Scroll ----
function initNavbar() {
  window.addEventListener('scroll', () => {
    const navbar = document.getElementById('navbar');
    navbar.classList.toggle('scrolled', window.scrollY > 50);
  });
  document.getElementById('hamburger-btn')?.addEventListener('click', () => {
    document.getElementById('mobile-menu').classList.toggle('open');
  });
}

// ---- Intersection Observer for animations ----
function initAnimations() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });
  document.querySelectorAll('.animate-fade-up').forEach(el => observer.observe(el));
}

// ---- Render Product Card ----
function renderProductCard(product) {
  const isWishlisted = state.wishlist.includes(product.id);
  const badgeClass = {
    'BEST SELLER': 'badge-best',
    'NEW': 'badge-new',
    'PREMIUM': 'badge-premium',
    'HOT DEAL': 'badge-hot',
    'SALE': 'badge-sale',
    'LUXURY': 'badge-luxury',
  }[product.badge] || 'badge-sale';

  return `
    <div class="product-card animate-fade-up" onclick="navigateTo('product', ${product.id})">
      <div class="product-image-wrap">
        <img src="${product.image}" alt="${product.name}" loading="lazy" onerror="this.src='https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&q=80'">
        ${product.badge ? `<span class="product-badge ${badgeClass}">${product.badge}</span>` : ''}
        ${product.discount > 0 ? `<span class="discount-badge">-${product.discount}%</span>` : ''}
        <div class="product-actions" onclick="event.stopPropagation()">
          <button class="quick-add-btn" onclick="addToCart(${product.id})">🛒 Add to Cart</button>
          <button class="wishlist-btn ${isWishlisted ? 'active' : ''}" data-wishlist="${product.id}" onclick="toggleWishlist(${product.id})">${isWishlisted ? '❤️' : '🤍'}</button>
        </div>
      </div>
      <div class="product-info">
        <div class="product-category">${CATEGORIES.find(c => c.id === product.category)?.name || product.category}</div>
        <div class="product-name">${product.name}</div>
        <div class="product-rating">
          <span class="stars">${'★'.repeat(Math.floor(product.rating))}${'☆'.repeat(5 - Math.floor(product.rating))}</span>
          <span class="rating-count">${product.rating} · ${product.reviews} reviews</span>
        </div>
        <div class="product-price">
          <span class="price-current">$${product.price.toFixed(2)}</span>
          ${product.originalPrice ? `<span class="price-original">$${product.originalPrice.toFixed(2)}</span>` : ''}
        </div>
      </div>
    </div>
  `;
}

// ---- Render Home Page ----
function renderHomePage() {
  // Hero slides
  const heroContainer = document.getElementById('hero-slides');
  if (heroContainer) {
    heroContainer.innerHTML = HERO_SLIDES.map((slide, i) => `
      <div class="hero-slide ${i === 0 ? 'active' : ''}">
        <img src="${slide.image}" alt="${slide.title}" onerror="this.src='https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1400&q=80'">
        <div class="hero-overlay"></div>
        <div class="hero-content">
          <div class="inner">
            <div class="hero-label">${slide.label}</div>
            <h1 class="hero-title">
              ${slide.title}
              <span class="highlight">${slide.highlight}</span>
            </h1>
            <p class="hero-subtitle">${slide.subtitle}</p>
            <div class="hero-actions">
              <button class="btn btn-primary btn-lg" onclick="navigateTo('shop')">${slide.cta} →</button>
              <button class="btn btn-outline btn-lg" onclick="navigateTo('shop')">${slide.ctaSecondary}</button>
            </div>
          </div>
        </div>
      </div>
    `).join('');
  }

  // Hero dots
  const dotsContainer = document.getElementById('hero-dots');
  if (dotsContainer) {
    dotsContainer.innerHTML = HERO_SLIDES.map((_, i) => `<div class="hero-dot ${i === 0 ? 'active' : ''}"></div>`).join('');
  }

  // Categories
  const catImages = {
    fresh: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600&q=80',
    bakery: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=600&q=80',
    seafood: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=600&q=80',
    meat: 'https://images.unsplash.com/photo-1558030006-450675393462?w=600&q=80',
    dairy: 'https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?w=600&q=80',
    snacks: 'https://images.unsplash.com/photo-1481391319762-47dff72954d9?w=600&q=80',
    beverages: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=600&q=80',
  };
  const catContainer = document.getElementById('categories-grid');
  if (catContainer) {
    catContainer.innerHTML = CATEGORIES.filter(c => c.id !== 'all').slice(0, 4).map(cat => `
      <div class="category-card animate-fade-up" onclick="navigateTo('shop'); setTimeout(() => filterByCategory('${cat.id}'), 100)">
        <img src="${catImages[cat.id] || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&q=80'}" alt="${cat.name}" loading="lazy" onerror="this.src='https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&q=80'">
        <div class="overlay"></div>
        <div class="content">
          <div class="icon">${cat.icon}</div>
          <h3>${cat.name}</h3>
          <div class="shop-link">Shop Now →</div>
        </div>
      </div>
    `).join('');
  }

  // Top Sale Products
  const saleContainer = document.getElementById('top-sale-grid');
  if (saleContainer) {
    const saleProducts = PRODUCTS.filter(p => p.discount > 0).slice(0, 4);
    saleContainer.innerHTML = saleProducts.map(renderProductCard).join('');
  }

  // Featured Products
  const featuredContainer = document.getElementById('featured-grid');
  if (featuredContainer) {
    const featured = PRODUCTS.slice(0, 8);
    featuredContainer.innerHTML = featured.map(renderProductCard).join('');
  }

  // Testimonials
  const testContainer = document.getElementById('testimonials-grid');
  if (testContainer) {
    testContainer.innerHTML = TESTIMONIALS.map(t => `
      <div class="testimonial-card animate-fade-up">
        <div class="testimonial-stars">${'★'.repeat(t.rating)}</div>
        <p class="testimonial-text">"${t.text}"</p>
        <div class="testimonial-author">
          <img src="${t.avatar}" alt="${t.name}" onerror="this.src='https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&q=80'">
          <div>
            <div class="author-name">${t.name}</div>
            <div class="author-role">${t.role}</div>
          </div>
        </div>
      </div>
    `).join('');
  }

  setTimeout(initAnimations, 100);
  initHeroSlider();
}

// ---- Render Shop Page ----
function renderShopPage() {
  const container = document.getElementById('shop-products-grid');
  if (!container) return;
  let filtered = [...PRODUCTS];
  if (state.shopFilters.category !== 'all') {
    filtered = filtered.filter(p => p.category === state.shopFilters.category);
  }
  if (state.shopFilters.search) {
    const q = state.shopFilters.search.toLowerCase();
    filtered = filtered.filter(p => p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q));
  }
  filtered = filtered.filter(p => p.price >= state.shopFilters.minPrice && p.price <= state.shopFilters.maxPrice);
  switch (state.shopFilters.sort) {
    case 'price-asc': filtered.sort((a, b) => a.price - b.price); break;
    case 'price-desc': filtered.sort((a, b) => b.price - a.price); break;
    case 'rating': filtered.sort((a, b) => b.rating - a.rating); break;
    case 'discount': filtered.sort((a, b) => b.discount - a.discount); break;
    case 'name': filtered.sort((a, b) => a.name.localeCompare(b.name)); break;
  }
  const count = document.getElementById('results-count');
  if (count) count.textContent = `${filtered.length} products found`;
  if (filtered.length === 0) {
    container.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:60px;color:var(--text-secondary)"><div style="font-size:3rem;margin-bottom:16px">🔍</div><p>No products found. Try adjusting your filters.</p></div>`;
  } else {
    container.innerHTML = filtered.map(renderProductCard).join('');
  }
  // Update category tabs
  document.querySelectorAll('.cat-tab').forEach(tab => {
    tab.classList.toggle('active', tab.dataset.cat === state.shopFilters.category);
  });
  setTimeout(initAnimations, 100);
}

function filterByCategory(catId) {
  state.shopFilters.category = catId;
  renderShopPage();
}

// ---- Render Product Detail ----
function renderProductDetail(productId) {
  const product = PRODUCTS.find(p => p.id === productId);
  if (!product) return;
  const container = document.getElementById('product-detail-content');
  if (!container) return;
  const isWishlisted = state.wishlist.includes(product.id);
  const catName = CATEGORIES.find(c => c.id === product.category)?.name || product.category;
  const related = PRODUCTS.filter(p => p.category === product.category && p.id !== product.id).slice(0, 4);

  container.innerHTML = `
    <div class="breadcrumb">
      <a href="#" onclick="navigateTo('home')">Home</a>
      <span class="sep">›</span>
      <a href="#" onclick="navigateTo('shop')">Shop</a>
      <span class="sep">›</span>
      <a href="#" onclick="navigateTo('shop'); filterByCategory('${product.category}')">${catName}</a>
      <span class="sep">›</span>
      <span class="current">${product.name}</span>
    </div>
    <div class="product-detail-grid">
      <div class="product-gallery">
        <div class="main-image">
          <img id="main-product-img" src="${product.image}" alt="${product.name}" onerror="this.src='https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&q=80'">
        </div>
        <div class="thumb-grid">
          ${[product.image, ...getRelatedImages(product)].slice(0, 4).map((img, i) => `
            <div class="thumb ${i === 0 ? 'active' : ''}" onclick="changeMainImage(this, '${img}')">
              <img src="${img}" alt="View ${i+1}" onerror="this.src='https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=200&q=80'">
            </div>
          `).join('')}
        </div>
      </div>
      <div class="product-detail-info">
        <div class="product-detail-category">${catName}</div>
        <h1 class="product-detail-name">${product.name}</h1>
        <div class="product-detail-rating">
          <span class="detail-stars">${'★'.repeat(Math.floor(product.rating))}${'☆'.repeat(5-Math.floor(product.rating))}</span>
          <span class="detail-rating-num">${product.rating}</span>
          <span class="detail-reviews">(${product.reviews} reviews)</span>
        </div>
        <div class="product-detail-price">
          <span class="detail-price-current">$${product.price.toFixed(2)}</span>
          ${product.originalPrice ? `<span class="detail-price-original">$${product.originalPrice.toFixed(2)}</span>` : ''}
          ${product.discount > 0 ? `<span class="detail-discount">Save ${product.discount}%</span>` : ''}
        </div>
        <p class="product-detail-desc">${product.description}</p>
        <div class="product-tags">
          ${product.tags.map(tag => `<span class="tag-pill">${tag}</span>`).join('')}
        </div>
        <div class="quantity-selector">
          <label>Quantity:</label>
          <div class="qty-control">
            <button class="qty-btn" onclick="changeQty(-1)">−</button>
            <input class="qty-input" id="detail-qty" type="number" value="1" min="1" max="${product.stock}">
            <button class="qty-btn" onclick="changeQty(1)">+</button>
          </div>
          <span style="font-size:0.8rem;color:var(--text-muted)">${product.stock} in stock</span>
        </div>
        <div class="detail-actions">
          <button class="btn-add-cart" onclick="addToCart(${product.id}, parseInt(document.getElementById('detail-qty').value))">
            🛒 Add to Cart
          </button>
          <button class="btn-wishlist ${isWishlisted ? 'active' : ''}" data-wishlist="${product.id}" onclick="toggleWishlist(${product.id})">
            ${isWishlisted ? '❤️' : '🤍'}
          </button>
        </div>
        <div class="detail-features">
          <div class="detail-feature"><span class="icon">🚚</span> Free delivery over $100</div>
          <div class="detail-feature"><span class="icon">🔒</span> Secure payment</div>
          <div class="detail-feature"><span class="icon">↩️</span> 30-day returns</div>
          <div class="detail-feature"><span class="icon">🌿</span> Sustainably sourced</div>
        </div>
      </div>
    </div>
    <div style="padding-bottom:80px">
      <div class="section-header">
        <div>
          <div class="section-label">You May Also Like</div>
          <h2 class="section-title">Related <span>Products</span></h2>
        </div>
        <a href="#" class="view-all-link" onclick="navigateTo('shop'); filterByCategory('${product.category}')">View All →</a>
      </div>
      <div class="products-grid">
        ${related.map(renderProductCard).join('')}
      </div>
    </div>
  `;
  setTimeout(initAnimations, 100);
}

function getRelatedImages(product) {
  const extras = PRODUCTS.filter(p => p.category === product.category && p.id !== product.id).slice(0, 3).map(p => p.image);
  return extras;
}

function changeMainImage(thumb, src) {
  document.getElementById('main-product-img').src = src;
  document.querySelectorAll('.thumb').forEach(t => t.classList.remove('active'));
  thumb.classList.add('active');
}

function changeQty(delta) {
  const input = document.getElementById('detail-qty');
  if (!input) return;
  const newVal = Math.max(1, parseInt(input.value) + delta);
  input.value = newVal;
}

// ---- Render Cart Page ----
function renderCartPage() {
  const container = document.getElementById('cart-items-container');
  const summaryContainer = document.getElementById('cart-summary-container');
  if (!container) return;

  if (state.cart.length === 0) {
    container.innerHTML = `
      <div class="empty-cart">
        <div class="icon">🛒</div>
        <h3>Your cart is empty</h3>
        <p>Looks like you haven't added anything yet.</p>
        <button class="btn btn-primary" onclick="navigateTo('shop')">Start Shopping →</button>
      </div>
    `;
    if (summaryContainer) summaryContainer.innerHTML = '';
    return;
  }

  const subtotal = getCartTotal();
  const shipping = subtotal >= 100 ? 0 : 9.99;
  const tax = subtotal * 0.08;
  const total = subtotal + shipping + tax;

  container.innerHTML = state.cart.map(item => {
    const p = PRODUCTS.find(pr => pr.id === item.id);
    if (!p) return '';
    return `
      <div class="cart-item">
        <div class="cart-item-img" onclick="navigateTo('product', ${p.id})" style="cursor:pointer">
          <img src="${p.image}" alt="${p.name}" onerror="this.src='https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=200&q=80'">
        </div>
        <div>
          <div class="cart-item-name">${p.name}</div>
          <div class="cart-item-cat">${CATEGORIES.find(c => c.id === p.category)?.name || p.category}</div>
          <div class="cart-item-qty">
            <button class="qty-btn" onclick="updateCartQty(${p.id}, ${item.qty - 1})">−</button>
            <span class="qty-num">${item.qty}</span>
            <button class="qty-btn" onclick="updateCartQty(${p.id}, ${item.qty + 1})">+</button>
          </div>
        </div>
        <div class="cart-item-right">
          <div class="cart-item-price">$${(p.price * item.qty).toFixed(2)}</div>
          <div class="cart-item-remove" onclick="removeFromCart(${p.id})">🗑️ Remove</div>
        </div>
      </div>
    `;
  }).join('');

  if (summaryContainer) {
    summaryContainer.innerHTML = `
      <div class="cart-summary">
        <h3>Order Summary</h3>
        <div class="summary-row">
          <span class="label">Subtotal (${getCartCount()} items)</span>
          <span>$${subtotal.toFixed(2)}</span>
        </div>
        <div class="summary-row">
          <span class="label">Shipping</span>
          <span>${shipping === 0 ? '<span style="color:var(--success)">FREE</span>' : '$' + shipping.toFixed(2)}</span>
        </div>
        <div class="summary-row">
          <span class="label">Tax (8%)</span>
          <span>$${tax.toFixed(2)}</span>
        </div>
        <div class="summary-row total">
          <span class="label">Total</span>
          <span>$${total.toFixed(2)}</span>
        </div>
        ${subtotal < 100 ? `<div class="free-shipping-note">🚚 Add $${(100 - subtotal).toFixed(2)} more for free shipping!</div>` : '<div class="free-shipping-note">✅ You qualify for free shipping!</div>'}
        <div class="promo-input">
          <input type="text" placeholder="Promo code" id="promo-code">
          <button onclick="applyPromo()">Apply</button>
        </div>
        <button class="checkout-btn" onclick="navigateTo('checkout')">Proceed to Checkout →</button>
      </div>
    `;
  }
}

function applyPromo() {
  const code = document.getElementById('promo-code')?.value.toUpperCase();
  if (code === 'FRESH10') {
    showToast('🎉 Promo code applied! 10% off', 'success');
  } else {
    showToast('❌ Invalid promo code', 'error');
  }
}

// ---- Render Checkout Page ----
function renderCheckoutPage() {
  const container = document.getElementById('checkout-content');
  if (!container) return;
  const subtotal = getCartTotal();
  const shipping = subtotal >= 100 ? 0 : 9.99;
  const tax = subtotal * 0.08;
  const total = subtotal + shipping + tax;

  container.innerHTML = `
    <div class="checkout-layout">
      <div>
        <div class="checkout-form-section">
          <h3><span class="step-num">1</span> Contact Information</h3>
          <div class="form-grid">
            <div class="form-group"><label>First Name</label><input type="text" placeholder="John"></div>
            <div class="form-group"><label>Last Name</label><input type="text" placeholder="Doe"></div>
            <div class="form-group full"><label>Email Address</label><input type="email" placeholder="john@example.com"></div>
            <div class="form-group full"><label>Phone Number</label><input type="tel" placeholder="+1 (555) 000-0000"></div>
          </div>
        </div>
        <div class="checkout-form-section">
          <h3><span class="step-num">2</span> Shipping Address</h3>
          <div class="form-grid">
            <div class="form-group full"><label>Street Address</label><input type="text" placeholder="123 Main Street"></div>
            <div class="form-group full"><label>Apartment / Suite (optional)</label><input type="text" placeholder="Apt 4B"></div>
            <div class="form-group"><label>City</label><input type="text" placeholder="New York"></div>
            <div class="form-group"><label>State</label><input type="text" placeholder="NY"></div>
            <div class="form-group"><label>ZIP Code</label><input type="text" placeholder="10001"></div>
            <div class="form-group"><label>Country</label>
              <select><option>United States</option><option>Canada</option><option>United Kingdom</option><option>Australia</option></select>
            </div>
          </div>
        </div>
        <div class="checkout-form-section">
          <h3><span class="step-num">3</span> Payment Method</h3>
          <div class="payment-methods">
            <div class="payment-method active" onclick="selectPayment(this)">
              <div class="pm-icon">💳</div>
              <div class="pm-name">Credit Card</div>
            </div>
            <div class="payment-method" onclick="selectPayment(this)">
              <div class="pm-icon">🅿️</div>
              <div class="pm-name">PayPal</div>
            </div>
            <div class="payment-method" onclick="selectPayment(this)">
              <div class="pm-icon">📱</div>
              <div class="pm-name">Apple Pay</div>
            </div>
          </div>
          <div class="form-grid">
            <div class="form-group full"><label>Card Number</label><input type="text" placeholder="1234 5678 9012 3456"></div>
            <div class="form-group"><label>Expiry Date</label><input type="text" placeholder="MM/YY"></div>
            <div class="form-group"><label>CVV</label><input type="text" placeholder="123"></div>
          </div>
        </div>
      </div>
      <div>
        <div class="order-summary-panel">
          <h3>Order Summary (${getCartCount()} items)</h3>
          <div style="max-height:280px;overflow-y:auto;margin-bottom:16px">
            ${state.cart.map(item => {
              const p = PRODUCTS.find(pr => pr.id === item.id);
              if (!p) return '';
              return `
                <div class="order-item">
                  <img src="${p.image}" alt="${p.name}" onerror="this.src='https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=100&q=80'">
                  <div class="order-item-info">
                    <div class="order-item-name">${p.name}</div>
                    <div class="order-item-qty">Qty: ${item.qty}</div>
                  </div>
                  <div class="order-item-price">$${(p.price * item.qty).toFixed(2)}</div>
                </div>
              `;
            }).join('')}
          </div>
          <div class="summary-row"><span class="label">Subtotal</span><span>$${subtotal.toFixed(2)}</span></div>
          <div class="summary-row"><span class="label">Shipping</span><span>${shipping === 0 ? '<span style="color:var(--success)">FREE</span>' : '$' + shipping.toFixed(2)}</span></div>
          <div class="summary-row"><span class="label">Tax</span><span>$${tax.toFixed(2)}</span></div>
          <div class="summary-row total"><span class="label">Total</span><span>$${total.toFixed(2)}</span></div>
          <button class="place-order-btn" onclick="placeOrder()">🎉 Place Order — $${total.toFixed(2)}</button>
        </div>
      </div>
    </div>
  `;
}

function selectPayment(el) {
  document.querySelectorAll('.payment-method').forEach(m => m.classList.remove('active'));
  el.classList.add('active');
}

function placeOrder() {
  state.cart = [];
  saveCart();
  updateCartDrawer();
  showToast('🎉 Order placed successfully! Thank you for your purchase.', 'success');
  setTimeout(() => navigateTo('home'), 1500);
}

// ---- Render About Page ----
function renderAboutPage() {
  const container = document.getElementById('about-content');
  if (!container) return;
  container.innerHTML = `
    <div class="about-hero">
      <img src="https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=1400&q=80" alt="About FreshBite" onerror="this.src='https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1400&q=80'">
      <div class="overlay"></div>
      <div class="content">
        <div class="section-label" style="justify-content:center">Our Story</div>
        <h1>Bringing the World's <span style="color:var(--primary)">Finest Foods</span> to Your Table</h1>
        <p>We believe everyone deserves access to premium, fresh, and sustainably sourced food products.</p>
      </div>
    </div>
    <div class="container">
      <div class="about-values animate-fade-up">
        <div class="value-card">
          <div class="value-icon">🌿</div>
          <h3>Sustainably Sourced</h3>
          <p>We partner with farmers and producers who share our commitment to sustainable and ethical practices.</p>
        </div>
        <div class="value-card">
          <div class="value-icon">⭐</div>
          <h3>Premium Quality</h3>
          <p>Every product is carefully selected and quality-checked to ensure you receive only the finest ingredients.</p>
        </div>
        <div class="value-card">
          <div class="value-icon">🚚</div>
          <h3>Fast Delivery</h3>
          <p>Our cold-chain logistics ensure your fresh products arrive in perfect condition, right to your door.</p>
        </div>
      </div>
      <div class="about-stats animate-fade-up">
        <div class="about-stat"><div class="num">50K+</div><div class="label">Happy Customers</div></div>
        <div class="about-stat"><div class="num">500+</div><div class="label">Premium Products</div></div>
        <div class="about-stat"><div class="num">4.9★</div><div class="label">Average Rating</div></div>
        <div class="about-stat"><div class="num">120+</div><div class="label">Trusted Suppliers</div></div>
      </div>
      <div class="section-header animate-fade-up">
        <div>
          <div class="section-label">The Team</div>
          <h2 class="section-title">Meet Our <span>Experts</span></h2>
        </div>
      </div>
      <div class="team-grid animate-fade-up">
        <div class="team-card">
          <img src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&q=80" alt="CEO" onerror="this.src='https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&q=80'">
          <div class="info"><div class="name">James Mitchell</div><div class="role">Founder & CEO</div></div>
        </div>
        <div class="team-card">
          <img src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&q=80" alt="Chef" onerror="this.src='https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&q=80'">
          <div class="info"><div class="name">Sophie Laurent</div><div class="role">Head Chef & Curator</div></div>
        </div>
        <div class="team-card">
          <img src="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&q=80" alt="Sourcing" onerror="this.src='https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&q=80'">
          <div class="info"><div class="name">Carlos Rivera</div><div class="role">Head of Sourcing</div></div>
        </div>
        <div class="team-card">
          <img src="https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=400&q=80" alt="Marketing" onerror="this.src='https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&q=80'">
          <div class="info"><div class="name">Emma Chen</div><div class="role">Marketing Director</div></div>
        </div>
      </div>
    </div>
  `;
  setTimeout(initAnimations, 100);
}

// ---- Search ----
function handleSearch(query) {
  state.shopFilters.search = query;
  navigateTo('shop');
  setTimeout(() => renderShopPage(), 100);
}

// ---- Init App ----
function initApp() {
  updateCartBadge();
  renderHomePage();
  initNavbar();

  // Nav links
  document.querySelectorAll('[data-page]').forEach(el => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      const page = el.dataset.page;
      const productId = el.dataset.product ? parseInt(el.dataset.product) : null;
      navigateTo(page, productId);
      document.getElementById('mobile-menu')?.classList.remove('open');
    });
  });

  // Cart drawer
  document.getElementById('cart-btn')?.addEventListener('click', openCartDrawer);
  document.getElementById('cart-drawer-overlay')?.addEventListener('click', closeCartDrawer);
  document.getElementById('drawer-close')?.addEventListener('click', closeCartDrawer);
  document.getElementById('drawer-view-cart')?.addEventListener('click', () => { closeCartDrawer(); navigateTo('cart'); });
  document.getElementById('drawer-checkout')?.addEventListener('click', () => { closeCartDrawer(); navigateTo('checkout'); });

  // Search
  document.getElementById('nav-search-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleSearch(e.target.value);
  });

  // Newsletter
  document.getElementById('newsletter-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    showToast('🎉 Subscribed! Welcome to FreshBite.', 'success');
    e.target.reset();
  });
}

document.addEventListener('DOMContentLoaded', initApp);
