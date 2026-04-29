const products = [
  {
    id: "berries",
    name: "Berry Breakfast Box",
    category: "Produce",
    price: 8.95,
    rating: 4.9,
    unit: "1 box",
    description: "Strawberries, blueberries, and raspberries washed and ready.",
    image: "https://images.unsplash.com/photo-1498557850523-fd3d118b962e?auto=format&fit=crop&w=700&q=80"
  },
  {
    id: "greens",
    name: "Crisp Salad Greens",
    category: "Produce",
    price: 4.5,
    rating: 4.7,
    unit: "250 g",
    description: "A bright mix of romaine, spinach, herbs, and rocket.",
    image: "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=700&q=80"
  },
  {
    id: "sourdough",
    name: "Country Sourdough",
    category: "Bakery",
    price: 5.75,
    rating: 4.8,
    unit: "1 loaf",
    description: "Slow-fermented loaf with a crisp crust and tender center.",
    image: "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=700&q=80"
  },
  {
    id: "croissants",
    name: "Butter Croissants",
    category: "Bakery",
    price: 6.4,
    rating: 4.6,
    unit: "4 pack",
    description: "Flaky bakery croissants for breakfast or coffee breaks.",
    image: "https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=700&q=80"
  },
  {
    id: "grain-bowl",
    name: "Chicken Grain Bowl",
    category: "Ready Meals",
    price: 11.9,
    rating: 4.8,
    unit: "1 bowl",
    description: "Roasted chicken, quinoa, vegetables, and lemon dressing.",
    image: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=700&q=80"
  },
  {
    id: "pasta",
    name: "Tomato Basil Pasta",
    category: "Ready Meals",
    price: 9.8,
    rating: 4.5,
    unit: "1 tray",
    description: "Fresh pasta with tomato sauce, basil, and parmesan.",
    image: "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=700&q=80"
  },
  {
    id: "juice",
    name: "Cold-Pressed Juice",
    category: "Drinks",
    price: 4.95,
    rating: 4.4,
    unit: "330 ml",
    description: "Orange, carrot, ginger, and apple with no added sugar.",
    image: "https://images.unsplash.com/photo-1622597467836-f3285f2131b8?auto=format&fit=crop&w=700&q=80"
  },
  {
    id: "coffee",
    name: "Iced Latte Bottle",
    category: "Drinks",
    price: 3.95,
    rating: 4.6,
    unit: "300 ml",
    description: "Cold espresso with oat milk, lightly sweetened.",
    image: "https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&w=700&q=80"
  },
  {
    id: "eggs",
    name: "Free Range Eggs",
    category: "Dairy",
    price: 6.2,
    rating: 4.7,
    unit: "12 count",
    description: "Large brown eggs from pasture-raised hens.",
    image: "https://images.unsplash.com/photo-1506976785307-8732e854ad03?auto=format&fit=crop&w=700&q=80"
  },
  {
    id: "yogurt",
    name: "Greek Yogurt",
    category: "Dairy",
    price: 4.8,
    rating: 4.5,
    unit: "500 g",
    description: "Thick plain yogurt for bowls, smoothies, and sauces.",
    image: "https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=700&q=80"
  },
  {
    id: "rice",
    name: "Jasmine Rice",
    category: "Pantry",
    price: 7.5,
    rating: 4.8,
    unit: "2 kg",
    description: "Fragrant long-grain rice for everyday cooking.",
    image: "https://images.unsplash.com/photo-1536304993881-ff6e9eefa2a6?auto=format&fit=crop&w=700&q=80"
  },
  {
    id: "olive-oil",
    name: "Extra Virgin Olive Oil",
    category: "Pantry",
    price: 12.6,
    rating: 4.9,
    unit: "500 ml",
    description: "Peppery first-press oil for salads and finishing.",
    image: "https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=700&q=80"
  }
];

const state = {
  category: "All",
  search: "",
  sort: "featured",
  promoApplied: false,
  cart: JSON.parse(localStorage.getItem("freshBasketCart") || "{}")
};

const productGrid = document.querySelector("#productGrid");
const categoryFilters = document.querySelector("#categoryFilters");
const searchInput = document.querySelector("#searchInput");
const sortSelect = document.querySelector("#sortSelect");
const cartItems = document.querySelector("#cartItems");
const subtotalValue = document.querySelector("#subtotalValue");
const deliveryValue = document.querySelector("#deliveryValue");
const discountValue = document.querySelector("#discountValue");
const totalValue = document.querySelector("#totalValue");
const checkoutButton = document.querySelector("#checkoutButton");
const promoInput = document.querySelector("#promoInput");
const promoMessage = document.querySelector("#promoMessage");
const emptyState = document.querySelector("#emptyState");
const mobileCartButton = document.querySelector("#mobileCartButton");
const mobileCartCount = document.querySelector("#mobileCartCount");
const cartPanel = document.querySelector("#cartPanel");
const closeCartButton = document.querySelector("#closeCartButton");
const checkoutDialog = document.querySelector("#checkoutDialog");
const checkoutSummary = document.querySelector("#checkoutSummary");

const formatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD"
});

function money(value) {
  return formatter.format(value);
}

function saveCart() {
  localStorage.setItem("freshBasketCart", JSON.stringify(state.cart));
}

function getCartLines() {
  return Object.entries(state.cart)
    .map(([id, quantity]) => {
      const product = products.find((item) => item.id === id);
      return product ? { ...product, quantity } : null;
    })
    .filter(Boolean);
}

function calculateTotals() {
  const subtotal = getCartLines().reduce((sum, item) => sum + item.price * item.quantity, 0);
  const delivery = subtotal === 0 || subtotal >= 35 ? 0 : 4.99;
  const discount = state.promoApplied ? subtotal * 0.1 : 0;
  return { subtotal, delivery, discount, total: subtotal + delivery - discount };
}

function renderFilters() {
  const categories = ["All", ...new Set(products.map((product) => product.category))];
  categoryFilters.innerHTML = categories
    .map(
      (category) => `
        <button class="filter-button ${category === state.category ? "active" : ""}" type="button" data-category="${category}">
          ${category}
        </button>
      `
    )
    .join("");
}

function getVisibleProducts() {
  const search = state.search.trim().toLowerCase();
  const filtered = products.filter((product) => {
    const categoryMatch = state.category === "All" || product.category === state.category;
    const text = `${product.name} ${product.category} ${product.description}`.toLowerCase();
    return categoryMatch && text.includes(search);
  });

  return filtered.sort((a, b) => {
    if (state.sort === "price-low") return a.price - b.price;
    if (state.sort === "price-high") return b.price - a.price;
    if (state.sort === "rating") return b.rating - a.rating;
    return products.indexOf(a) - products.indexOf(b);
  });
}

function renderProducts() {
  const visibleProducts = getVisibleProducts();
  emptyState.hidden = visibleProducts.length > 0;
  productGrid.innerHTML = visibleProducts
    .map(
      (product) => `
        <article class="product-card">
          <img src="${product.image}" alt="${product.name}" loading="lazy" />
          <div class="product-info">
            <div class="product-meta">
              <span>${product.category}</span>
              <span>${product.rating.toFixed(1)} stars</span>
            </div>
            <h3>${product.name}</h3>
            <p>${product.description}</p>
          </div>
          <div class="product-action">
            <span class="price">${money(product.price)} <small>/ ${product.unit}</small></span>
            <button class="add-button" type="button" data-add="${product.id}">Add</button>
          </div>
        </article>
      `
    )
    .join("");
}

function renderCart() {
  const lines = getCartLines();
  const itemCount = lines.reduce((sum, item) => sum + item.quantity, 0);
  const totals = calculateTotals();

  mobileCartCount.textContent = itemCount;
  checkoutButton.disabled = lines.length === 0;

  if (lines.length === 0) {
    cartItems.innerHTML = `<p class="cart-empty">Your basket is empty. Add a few items to see totals and checkout.</p>`;
  } else {
    cartItems.innerHTML = lines
      .map(
        (item) => `
          <article class="cart-item">
            <img src="${item.image}" alt="${item.name}" />
            <div class="cart-item-main">
              <div class="cart-item-top">
                <h3>${item.name}</h3>
                <strong>${money(item.price * item.quantity)}</strong>
              </div>
              <div class="quantity-control" aria-label="Quantity for ${item.name}">
                <button type="button" data-decrease="${item.id}" aria-label="Decrease ${item.name}">-</button>
                <span>${item.quantity}</span>
                <button type="button" data-increase="${item.id}" aria-label="Increase ${item.name}">+</button>
              </div>
            </div>
          </article>
        `
      )
      .join("");
  }

  subtotalValue.textContent = money(totals.subtotal);
  deliveryValue.textContent = totals.delivery === 0 ? "Free" : money(totals.delivery);
  discountValue.textContent = totals.discount > 0 ? `-${money(totals.discount)}` : money(0);
  totalValue.textContent = money(totals.total);
  saveCart();
}

function addToCart(id) {
  state.cart[id] = (state.cart[id] || 0) + 1;
  renderCart();
}

function changeQuantity(id, delta) {
  state.cart[id] = (state.cart[id] || 0) + delta;
  if (state.cart[id] <= 0) {
    delete state.cart[id];
  }
  renderCart();
}

function applyPromo() {
  const code = promoInput.value.trim().toUpperCase();
  promoMessage.classList.remove("success");

  if (code === "FRESH10") {
    state.promoApplied = true;
    promoMessage.textContent = "FRESH10 applied: 10% off groceries.";
    promoMessage.classList.add("success");
  } else if (code.length) {
    state.promoApplied = false;
    promoMessage.textContent = "Try FRESH10 for this demo.";
  } else {
    state.promoApplied = false;
    promoMessage.textContent = "";
  }

  renderCart();
}

function openCheckout() {
  const lines = getCartLines();
  const totals = calculateTotals();

  checkoutSummary.innerHTML = [
    ...lines.map(
      (item) => `
        <div class="summary-line">
          <span>${item.quantity} x ${item.name}</span>
          <strong>${money(item.price * item.quantity)}</strong>
        </div>
      `
    ),
    `
      <div class="summary-line">
        <span>Total</span>
        <strong>${money(totals.total)}</strong>
      </div>
    `
  ].join("");

  checkoutDialog.showModal();
}

categoryFilters.addEventListener("click", (event) => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  state.category = button.dataset.category;
  renderFilters();
  renderProducts();
});

productGrid.addEventListener("click", (event) => {
  const button = event.target.closest("[data-add]");
  if (!button) return;
  addToCart(button.dataset.add);
});

cartItems.addEventListener("click", (event) => {
  const increaseButton = event.target.closest("[data-increase]");
  const decreaseButton = event.target.closest("[data-decrease]");
  if (increaseButton) changeQuantity(increaseButton.dataset.increase, 1);
  if (decreaseButton) changeQuantity(decreaseButton.dataset.decrease, -1);
});

searchInput.addEventListener("input", (event) => {
  state.search = event.target.value;
  renderProducts();
});

sortSelect.addEventListener("change", (event) => {
  state.sort = event.target.value;
  renderProducts();
});

document.querySelector("#applyPromoButton").addEventListener("click", applyPromo);
checkoutButton.addEventListener("click", openCheckout);
mobileCartButton.addEventListener("click", () => cartPanel.classList.add("open"));
closeCartButton.addEventListener("click", () => cartPanel.classList.remove("open"));

document.querySelector("#placeOrderButton").addEventListener("click", () => {
  state.cart = {};
  state.promoApplied = false;
  promoInput.value = "";
  promoMessage.textContent = "Demo order placed. Basket cleared.";
  promoMessage.classList.add("success");
  renderCart();
});

renderFilters();
renderProducts();
renderCart();
