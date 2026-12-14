async function loadFeaturedProducts() {
    const container = document.getElementById("featured-products");

    if (!container) return;

    try {
        const products = await apiRequest("/products");

        container.innerHTML = products.slice(0, 6).map(product => `
            <article class="product-card">

                <a href="product.html?id=${product.id}">
                    <img
                        src="${escapeHTML(product.image || "")}"
                        alt="${escapeHTML(product.name)}"
                        loading="lazy"
                    >
                </a>

                <div class="product-info">

                    <h3>
                        ${escapeHTML(product.name)}
                    </h3>

                    <p>
                        ฿${Number(product.price).toLocaleString("th-TH")}
                    </p>

                </div>

            </article>
        `).join("");

    } catch (error) {
        container.textContent = "Unable to load products.";
    }
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

loadFeaturedProducts();