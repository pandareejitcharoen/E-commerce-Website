import express from "express";
import { prisma } from "../config/database.js";
import { authenticate, adminOnly } from "../middleware/auth.js";

const router = express.Router();

// Customer: Create Order
router.post("/", authenticate, async (req, res) => {
  try {
    const { items } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        message: "Cart is empty"
      });
    }

    const order = await prisma.$transaction(async (tx) => {
      const productIds = [...new Set(
        items.map(item => Number(item.productId))
      )];

      if (
        productIds.length !== items.length ||
        items.some(item =>
          !Number.isInteger(Number(item.quantity)) ||
          Number(item.quantity) < 1
        )
      ) {
        throw new Error("Invalid cart items");
      }

      const products = await tx.product.findMany({
        where: {
          id: { in: productIds },
          active: true
        }
      });

      if (products.length !== productIds.length) {
        throw new Error("Product unavailable");
      }

      let total = 0;

      const orderItems = products.map(product => {
        const item = items.find(
          i => Number(i.productId) === product.id
        );

        if (product.stock < Number(item.quantity)) {
          throw new Error(`Insufficient stock: ${product.name}`);
        }

        const price = Number(product.price);
        total += price * Number(item.quantity);

        return {
          productId: product.id,
          quantity: Number(item.quantity),
          price
        };
      });

      for (const item of orderItems) {
        const result = await tx.product.updateMany({
          where: {
            id: item.productId,
            active: true,
            stock: { gte: item.quantity }
          },
          data: {
            stock: { decrement: item.quantity }
          }
        });

        if (result.count !== 1) {
          throw new Error("Stock changed. Please try again.");
        }
      }

      return tx.order.create({
        data: {
          orderNumber: `AP-${Date.now()}-${req.user.id}`,
          userId: req.user.id,
          total,
          currency: "thb",
          items: {
            create: orderItems
          }
        },
        include: {
          items: {
            include: { product: true }
          }
        }
      });
    });

    res.status(201).json({
      message: "Order created",
      order
    });

  } catch (error) {
    res.status(400).json({
      message: error.message || "Unable to create order"
    });
  }
});

// Customer: View own orders
router.get("/my-orders", authenticate, async (req, res) => {
  const orders = await prisma.order.findMany({
    where: {
      userId: req.user.id
    },
    include: {
      items: {
        include: { product: true }
      },
      payment: true
    },
    orderBy: {
      createdAt: "desc"
    }
  });

  res.json(orders);
});

// Admin: View all orders
router.get("/", authenticate, adminOnly, async (req, res) => {
  const orders = await prisma.order.findMany({
    include: {
      user: {
        select: {
          name: true,
          email: true
        }
      },
      items: {
        include: { product: true }
      },
      payment: true
    },
    orderBy: {
      createdAt: "desc"
    }
  });

  res.json(orders);
});

// Admin: Update order status
router.patch("/:id/status", authenticate, adminOnly, async (req, res) => {
  const allowed = [
    "PROCESSING",
    "SHIPPED",
    "COMPLETED",
    "CANCELLED"
  ];

  const { status } = req.body;

  if (!allowed.includes(status)) {
    return res.status(400).json({
      message: "Invalid order status"
    });
  }

  const updated = await prisma.order.update({
    where: {
      id: Number(req.params.id)
    },
    data: { status }
  });

  res.json(updated);
});

export default router;