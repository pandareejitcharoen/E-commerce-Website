import express from "express";
import Stripe from "stripe";
import { prisma } from "../config/database.js";

const router = express.Router();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

router.post(
  "/",
  express.raw({ type: "application/json" }),
  async (req, res) => {
    let event;

    try {
      event = stripe.webhooks.constructEvent(
        req.body,
        req.headers["stripe-signature"],
        process.env.STRIPE_WEBHOOK_SECRET
      );
    } catch {
      return res.status(400).send("Invalid webhook signature");
    }

    try {
      if (event.type === "checkout.session.completed") {
        const session = event.data.object;
        const orderId = Number(session.metadata?.orderId);

        if (!orderId || session.payment_status !== "paid") {
          return res.json({ received: true });
        }

        await prisma.$transaction(async tx => {
          const payment = await tx.payment.findUnique({
            where: { providerRef: session.id }
          });

          if (!payment) return;

          await tx.payment.updateMany({
            where: {
              id: payment.id,
              status: "PENDING"
            },
            data: {
              status: "PAID"
            }
          });

          await tx.order.updateMany({
            where: {
              id: orderId,
              status: "PENDING"
            },
            data: {
              status: "PAID"
            }
          });
        });
      }

      res.json({ received: true });

    } catch {
      res.status(500).json({
        message: "Webhook processing failed"
      });
    }
  }
);

export default router;