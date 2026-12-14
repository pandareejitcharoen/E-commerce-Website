import { prisma } from "../config/database.js";

const OPN_URL = "https://api.omise.co";

export async function createPromptPayPayment(order) {
    const key = process.env.OPN_SECRET_KEY;

    if (!key || !key.startsWith("skey_test_")) {
        throw new Error("Opn Test Key is required");
    }

    const auth = Buffer.from(`${key}:`).toString("base64");

    const sourceResponse = await fetch(
        `${OPN_URL}/sources`,
        {
            method: "POST",
            headers: {
                Authorization: `Basic ${auth}`,
                "Content-Type": "application/x-www-form-urlencoded"
            },
            body: new URLSearchParams({
                type: "promptpay",
                amount: String(Math.round(Number(order.total) * 100)),
                currency: "thb"
            })
        }
    );

    const source = await sourceResponse.json();

    if (!sourceResponse.ok) {
        throw new Error("Unable to create PromptPay source");
    }

    const chargeResponse = await fetch(
        `${OPN_URL}/charges`,
        {
            method: "POST",
            headers: {
                Authorization: `Basic ${auth}`,
                "Content-Type": "application/x-www-form-urlencoded"
            },
            body: new URLSearchParams({
                amount: String(Math.round(Number(order.total) * 100)),
                currency: "thb",
                source: source.id,
                return_uri: `${process.env.FRONTEND_URL}/success.html?order=${order.id}`
            })
        }
    );

    const charge = await chargeResponse.json();

    if (!chargeResponse.ok) {
        throw new Error("Unable to create PromptPay charge");
    }

    const payment = await prisma.payment.upsert({
        where: { orderId: order.id },
        create: {
            orderId: order.id,
            provider: "OPN",
            providerRef: charge.id,
            amount: order.total,
            currency: "thb",
            paymentUrl: charge.authorize_uri
        },
        update: {
            provider: "OPN",
            providerRef: charge.id,
            paymentUrl: charge.authorize_uri
        }
    });

    return {
        paymentUrl: payment.paymentUrl,
        chargeId: charge.id
    };
}