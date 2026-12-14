import "dotenv/config";

import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import path from "path";
import { fileURLToPath } from "url";

import { prisma } from "./config/database.js";

import authRoutes from "./routes/auth.js";
import productRoutes from "./routes/products.js";
import orderRoutes from "./routes/orders.js";
import paymentRoutes from "./routes/payments.js";
import stripeWebhook from "./routes/stripeWebhook.js";

const app = express();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

app.use(cors({
  origin: process.env.FRONTEND_URL,
  credentials: true
}));

app.use(cookieParser());

app.post(
  "/api/webhooks/stripe",
  express.raw({ type: "application/json" }),
  (req, res, next) => {
    // Stripe webhook router has its own raw parser.
    next();
  }
);

app.use("/api/webhooks/stripe", stripeWebhook);

app.use(express.json({ limit: "1mb" }));

app.use("/api", rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 200
}));

app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/payments", paymentRoutes);

app.use(express.static(
  path.resolve(__dirname, "../../frontend")
));

app.get("/api/health", (req, res) => {
  res.json({
    status: "OK",
    brand: "ALICE PANDAREE",
    currency: "THB"
  });
});

app.get("/", (req, res) => {
  res.sendFile(
    path.resolve(__dirname, "../../frontend/index.html")
  );
});

const PORT = process.env.PORT || 4000;

app.listen(PORT, async () => {
  try {
    await prisma.$connect();
    console.log("Database connected");
    console.log(`ALICE PANDAREE: http://localhost:${PORT}`);
  } catch (error) {
    console.error("Database connection failed:", error);
  }
});