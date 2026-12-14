const CART_KEY = "alice_pandaree_cart";

function getCart() {
    return JSON.parse(localStorage.getItem(CART_KEY) || "[]");
}

function saveCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    updateCartCount();
}

function addToCart(product) {
    const cart = getCart();

    const existing = cart.find(
        item => item.productId === product.id
    );

    if (existing) {
        existing.quantity += 1;
    } else {
        cart.push({
            productId: product.id,
            name: product.name,
            price: Number(product.price),
            image: product.image,
            quantity: 1
        });
    }

    saveCart(cart);
    alert("Added to shopping bag");
}

function removeFromCart(id) {
    saveCart(
        getCart().filter(item => item.productId !== id)
    );

    renderCart();
}

function updateQuantity(id, quantity) {
    const cart = getCart();
    const item = cart.find(p => p.productId === id);

    if (item) {
        item.quantity = Math.max(1, Number(quantity));
    }

    saveCart(cart);
    renderCart();
}

function updateCartCount() {
    const count = document.getElementById("cart-count");

    if (count) {
        count.textContent = getCart().reduce(
            (sum, item) => sum + item.quantity, 0
        );
    }
}

function renderCart() {
    const container = document.getElementById("cart-items");
    if (!container) return;

    const cart = getCart();

    if (!cart.length) {
        container.textContent = "Your shopping bag is empty.";
        return;
    }

    container.innerHTML = cart.map(item => `
        <div class="cart-item">
            <img src="${escapeHTML(item.image || "")}" alt="">
            <div>
                <h3>${escapeHTML(item.name)}</h3>
                <p>฿${item.price.toLocaleString("th-TH")}</p>

                <input
                    type="number"
                    min="1"
                    value="${item.quantity}"
                    onchange="updateQuantity(${item.productId}, this.value)"
                >

                <button onclick="removeFromCart(${item.productId})">
                    Remove
                </button>
            </div>
        </div>
    `).join("");

    const total = cart.reduce(
        (sum, item) => sum + item.price * item.quantity, 0
    );

    document.getElementById("cart-total").textContent =
        `฿${total.toLocaleString("th-TH")}`;
}

updateCartCount();