async function loadProduct() {
    const id = new URLSearchParams(location.search).get("id");
    const container = document.getElementById("product-detail");

    if (!id || !/^\d+$/.test(id)) {
        container.textContent = "Invalid product.";
        return;
    }

    try {
        const product = await apiRequest(`/products/${id}`);

        container.innerHTML = `
            <div class="product-grid">

                <img
                    src="${escapeHTML(product.image || "")}"
                    alt="${escapeHTML(product.name)}"
                    style="width:100%;"
                >

                <div>
                    <p class="eyebrow">ALICE PANDAREE COLLECTION</p>

                    <h1>${escapeHTML(product.name)}</h1>

                    <h2 style="color:var(--gold)">
                        ฿${Number(product.price).toLocaleString("th-TH")}
                    </h2>

                    <p>${escapeHTML(product.description)}</p>

                    <p>Stock: ${product.stock}</p>

                    <button
                        class="btn-primary"
                        id="add-product"
                        ${product.stock < 1 ? "disabled" : ""}
                    >
                        ADD TO BAG
                    </button>
                </div>

            </div>
        `;

        document.getElementById("add-product").onclick = () => {
            addToCart(product);
        };

    } catch {
        container.textContent = "Product not found.";
    }
}

loadProduct();