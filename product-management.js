
const productForm = document.getElementById("product-form");
const productContainer = document.getElementById("product-form-container");
const productTable = document.getElementById("product-table-body");
const productMessage = document.getElementById("product-message");

let editingProductId = null;

function field(id) {
    return document.getElementById(id);
}

function showProductForm() {
    productContainer.classList.remove("hidden");
    productMessage.textContent = "";
}

function hideProductForm() {
    productContainer.classList.add("hidden");
    productForm.reset();
    editingProductId = null;
    field("product-id").value = "";
    field("form-title").textContent = "Add New Product";
}

async function loadAdminProducts() {
    try {
        const products = await apiRequest("/products");

        productTable.innerHTML = products.map(product => `
            <tr>
                <td>
                    <img
                        class="product-thumb"
                        src="${escapeHTML(product.image || "")}"
                        alt=""
                    >
                </td>

                <td>${escapeHTML(product.name)}</td>

                <td>
                    ฿${Number(product.price).toLocaleString("th-TH")}
                    ${product.compareAtPrice != null
                        ? `<br><del>฿${Number(product.compareAtPrice).toLocaleString("th-TH")}</del>`
                        : ""}
                </td>

                <td>${product.stock}</td>

                <td>
                    <button
                        class="table-action"
                        data-edit="${product.id}"
                    >
                        EDIT
                    </button>

                    <button
                        class="table-action table-delete"
                        data-delete="${product.id}"
                    >
                        DEACTIVATE
                    </button>
                </td>
            </tr>
        `).join("");

        productTable.querySelectorAll("[data-edit]").forEach(button => {
            button.addEventListener("click", () => {
                editProduct(Number(button.dataset.edit), products);
            });
        });

        productTable.querySelectorAll("[data-delete]").forEach(button => {
            button.addEventListener("click", () => {
                deactivateProduct(Number(button.dataset.delete));
            });
        });

    } catch (error) {
        productTable.textContent = "Unable to load products.";
    }
}

function editProduct(id, products) {
    const product = products.find(item => item.id === id);

    if (!product) return;

    editingProductId = id;

    field("product-id").value = id;
    field("product-name").value = product.name;
    field("product-slug").value = product.slug;
    field("product-description").value = product.description;
    field("product-price").value = product.price;
    field("product-original-price").value =
        product.compareAtPrice ?? "";
    field("product-image").value = product.image ?? "";
    field("product-stock").value = product.stock;
    field("product-category").value = product.categoryId;

    field("form-title").textContent = "Edit Product";

    showProductForm();

    window.scrollTo({
        top: productContainer.offsetTop,
        behavior: "smooth"
    });
}

productForm.addEventListener("submit", async event => {
    event.preventDefault();

    const button = productForm.querySelector(
        'button[type="submit"]'
    );

    button.disabled = true;
    productMessage.textContent = "Saving product...";

    const data = {
        name: field("product-name").value.trim(),
        slug: field("product-slug").value.trim(),
        description: field("product-description").value.trim(),
        price: Number(field("product-price").value),
        compareAtPrice:
            field("product-original-price").value === ""
                ? null
                : Number(field("product-original-price").value),
        image: field("product-image").value.trim() || null,
        stock: Number(field("product-stock").value),
        categoryId: Number(field("product-category").value)
    };

    try {
        await apiRequest(
            editingProductId
                ? `/products/${editingProductId}`
                : "/products",
            {
                method: editingProductId ? "PUT" : "POST",
                body: JSON.stringify(data)
            }
        );

        productMessage.textContent = "Product saved successfully.";

        hideProductForm();
        await loadAdminProducts();

    } catch (error) {
        productMessage.textContent = error.message;
    } finally {
        button.disabled = false;
    }
});

async function deactivateProduct(id) {
    if (!confirm("Are you sure you want to deactivate this product?")) {
        return;
    }

    try {
        await apiRequest(`/products/${id}`, {
            method: "DELETE"
        });

        await loadAdminProducts();

    } catch (error) {
        alert(error.message);
    }
}

field("add-product-btn").addEventListener("click", () => {
    editingProductId = null;
    productForm.reset();
    field("form-title").textContent = "Add New Product";
    showProductForm();
});

field("cancel-product-btn").addEventListener("click", hideProductForm);

loadAdminProducts();
