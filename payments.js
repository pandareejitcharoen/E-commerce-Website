import express from "express";
import Stripe from "stripe";
import { prisma } from "../config/database.js";
import { authenticate } from "../middleware/auth.js";

const router = express.Router();

const stripe = new Stripe(
  process.env.STRIPE_SECRET_KEY
);

// Create Stripe Checkout
router.post("/stripe/:orderId", authenticate, async (req, res) => {
  try {
    const order = await prisma.order.findFirst({
      where: {
        id: Number(req.params.orderId),
        userId: req.user.id,
        status: "PENDING"
      },
      include: {
        items: {
          include: {
            product: true
          }
        }
      }
    });

    if (!order) {
      return res.status(404).json({
        message: "Order not found"
      });
    }

    const existing = await prisma.payment.findUnique({
      where: { orderId: order.id }
    });

    if (existing && existing.provider !== "STRIPE") {
      return res.status(409).json({
        message: "Another payment provider is already selected"
      });
    }

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      currency: "thb",
      line_items: order.items.map(item => ({
        price_data: {
          currency: "thb",
          product_data: {
            name: item.product.name
          },
          unit_amount: Math.round(Number(item.price) * 100)
        },
        quantity: item.quantity
      })),
      success_url:
        `${process.env.FRONTEND_URL}/success.html?order=${order.id}`,
      cancel_url:
        `${process.env.FRONTEND_URL}/checkout.html?cancelled=1`,
      metadata: {
        orderId: String(order.id)
      }
    });

    await prisma.payment.upsert({
      where: { orderId: order.id },
      create: {
        orderId: order.id,
        provider: "STRIPE",
        providerRef: session.id,
        amount: order.total,
        currency: "thb",
        paymentUrl: session.url
      },
      update: {
        providerRef: session.id,
        paymentUrl: session.url
      }
    });

    res.json({
      checkoutUrl: session.url
    });

  } catch (error) {
    res.status(500).json({
      message: "Unable to create payment session"
    });
  }
});

export default router;

import { createPromptPayPayment } from "../services/opn.js";

router.post("/opn/:orderId", authenticate, async (req, res) => {
    try {
        const order = await prisma.order.findFirst({
            where: {
                id: Number(req.params.orderId),
                userId: req.user.id,
                status: "PENDING"
            }
        });

        if (!order) {
            return res.status(404).json({
                message: "Order not found"
            });
        }

        const payment = await createPromptPayPayment(order);

        res.json(payment);

    } catch (error) {
        res.status(500).json({
            message: "Opn payment creation failed"
        });
    }
});