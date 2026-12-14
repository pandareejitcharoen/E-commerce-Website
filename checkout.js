const form = document.getElementById("checkout-form");

form.addEventListener("submit", async event => {
    event.preventDefault();

    const message = document.getElementById("checkout-message");
    const cart = getCart();

    if (!cart.length) {
        message.textContent = "Your cart is empty.";
        return;
    }

    const button = form.querySelector("button");
    button.disabled = true;

    try {
        const order = await apiRequest("/orders", {
            method: "POST",
            body: JSON.stringify({
                items: cart.map(item => ({
                    productId: item.productId,
                    quantity: item.quantity
                }))
            })
        });

        const paymentMethod = new FormData(form).get("payment");

        const payment = await apiRequest(
            `/payments/${paymentMethod.toLowerCase()}/${order.order.id}`,
            { method: "POST" }
        );

        if (payment.checkoutUrl) {
            location.href = payment.checkoutUrl;
        } else if (payment.paymentUrl) {
            location.href = payment.paymentUrl;
        }

    } catch (error) {
        message.textContent = error.message;
        button.disabled = false;
    }
});