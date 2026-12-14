async function loadAdminDashboard() {
    try {
        const me = await apiRequest("/auth/me");

        if (me.user.role !== "ADMIN") {
            location.href = "login.html";
            return;
        }

        const [products, orders] = await Promise.all([
            apiRequest("/products"),
            apiRequest("/orders")
        ]);

        const paidOrders = orders.filter(
            order => order.status !== "CANCELLED"
        );

        const revenue = orders
            .filter(order => order.status !== "CANCELLED")
            .filter(order => order.status !== "REFUNDED")
            .reduce((sum, order) =>
                sum + Number(order.total), 0
            );

        document.getElementById("revenue").textContent =
            `฿${revenue.toLocaleString("th-TH")}`;

        document.getElementById("orders-count").textContent =
            orders.length;

        document.getElementById("products-count").textContent =
            products.length;

        document.getElementById("customers-count").textContent =
            "—";

        document.getElementById("admin-products").innerHTML = `
            <table class="admin-table">
                <thead>
                    <tr>
                        <th>Product</th>
                        <th>Price</th>
                        <th>Stock</th>
                    </tr>
                </thead>
                <tbody>
                    ${products.map(product => `
                        <tr>
                            <td>${escapeHTML(product.name)}</td>
                            <td>฿${Number(product.price).toLocaleString("th-TH")}</td>
                            <td>${product.stock}</td>
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        `;

        document.getElementById("admin-orders").innerHTML = `
            <table class="admin-table">
                <thead>
                    <tr>
                        <th>Order</th>
                        <th>Customer</th>
                        <th>Total</th>
                        <th>Status</th>
                    </tr>
                </thead>
                <tbody>
                    ${orders.map(order => `
                        <tr>
                            <td>${escapeHTML(order.orderNumber)}</td>
                            <td>${escapeHTML(order.user.name)}</td>
                            <td>฿${Number(order.total).toLocaleString("th-TH")}</td>
                            <td>${escapeHTML(order.status)}</td>
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        `;

    } catch {
        location.href = "login.html";
    }
}

document.getElementById("logout").onclick = async () => {
    await apiRequest("/auth/logout", {
        method: "POST"
    });

    location.href = "login.html";
};

loadAdminDashboard();