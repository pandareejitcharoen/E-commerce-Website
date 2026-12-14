
import express from "express";
import { prisma } from "../config/database.js";
import {
  authenticate,
  adminOnly
} from "../middleware/auth.js";

const router = express.Router();

// GET ALL PRODUCTS
router.get("/", async (req, res) => {
  try {
    const { search, category } = req.query;

    const products = await prisma.product.findMany({
      where: {
        active: true,
        ...(search && {
          name: { contains: search }
        }),
        ...(category && {
          category: { slug: category }
        })
      },
      include: {
        category: true
      },
      orderBy: {
        createdAt: "desc"
      }
    });

    res.json(products);

  } catch {
    res.status(500).json({
      message: "Unable to load products"
    });
  }
});

// GET SINGLE PRODUCT
router.get("/:id", async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({
      message: "Invalid product ID"
    });
  }

  const product = await prisma.product.findFirst({
    where: {
      id,
      active: true
    },
    include: {
      category: true
    }
  });

  if (!product) {
    return res.status(404).json({
      message: "Product not found"
    });
  }

  res.json(product);
});

// ADMIN: CREATE PRODUCT
router.post("/", authenticate, adminOnly, async (req, res) => {
  try {
    const {
      name,
      slug,
      description,
      price,
      compareAtPrice,
      image,
      stock,
      categoryId
    } = req.body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof slug !== "string" ||
      !/^[a-z0-9-]+$/.test(slug) ||
      typeof description !== "string" ||
      !Number.isFinite(Number(price)) ||
      Number(price) < 0 ||
      !Number.isInteger(Number(stock)) ||
      Number(stock) < 0 ||
      !Number.isInteger(Number(categoryId))
    ) {
      return res.status(400).json({
        message: "Invalid product information"
      });
    }

    if (
      compareAtPrice != null &&
      (!Number.isFinite(Number(compareAtPrice)) ||
       Number(compareAtPrice) < Number(price))
    ) {
      return res.status(400).json({
        message: "Original price must be greater than sale price"
      });
    }

    const product = await prisma.product.create({
      data: {
        name: name.trim(),
        slug,
        description,
        price: Number(price),
        compareAtPrice:
          compareAtPrice == null || compareAtPrice === ""
            ? null
            : Number(compareAtPrice),
        image: image || null,
        stock: Number(stock),
        categoryId: Number(categoryId)
      }
    });

    res.status(201).json({
      message: "Product created",
      product
    });

  } catch (error) {
    res.status(400).json({
      message: "Unable to create product. Check slug and category."
    });
  }
});

// ADMIN: UPDATE PRODUCT
router.put("/:id", authenticate, adminOnly, async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({
        message: "Invalid product ID"
      });
    }

    const {
      name,
      slug,
      description,
      price,
      compareAtPrice,
      image,
      stock,
      categoryId,
      active
    } = req.body;

    const data = {};

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({ message: "Invalid name" });
      }
      data.name = name.trim();
    }

    if (slug !== undefined) {
      if (typeof slug !== "string" || !/^[a-z0-9-]+$/.test(slug)) {
        return res.status(400).json({ message: "Invalid slug" });
      }
      data.slug = slug;
    }

    if (description !== undefined) {
      if (typeof description !== "string") {
        return res.status(400).json({ message: "Invalid description" });
      }
      data.description = description;
    }

    if (price !== undefined) {
      if (!Number.isFinite(Number(price)) || Number(price) < 0) {
        return res.status(400).json({ message: "Invalid price" });
      }
      data.price = Number(price);
    }

    if (compareAtPrice !== undefined) {
      if (
        compareAtPrice !== null &&
        (!Number.isFinite(Number(compareAtPrice)) ||
          Number(compareAtPrice) < 0)
      ) {
        return res.status(400).json({ message: "Invalid original price" });
      }
      data.compareAtPrice =
        compareAtPrice === null || compareAtPrice === ""
          ? null
          : Number(compareAtPrice);
    }

    if (image !== undefined) {
      if (image !== null && typeof image !== "string") {
        return res.status(400).json({ message: "Invalid image URL" });
      }
      data.image = image;
    }

    if (stock !== undefined) {
      if (!Number.isInteger(Number(stock)) || Number(stock) < 0) {
        return res.status(400).json({ message: "Invalid stock" });
      }
      data.stock = Number(stock);
    }

    if (categoryId !== undefined) {
      if (!Number.isInteger(Number(categoryId))) {
        return res.status(400).json({ message: "Invalid category" });
      }
      data.categoryId = Number(categoryId);
    }

    if (active !== undefined) {
      if (typeof active !== "boolean") {
        return res.status(400).json({ message: "Invalid active status" });
      }
      data.active = active;
    }

    const updated = await prisma.product.update({
      where: { id },
      data
    });

    res.json({
      message: "Product updated",
      product: updated
    });

  } catch {
    res.status(400).json({
      message: "Unable to update product"
    });
  }
});

// ADMIN: DEACTIVATE PRODUCT
router.delete("/:id", authenticate, adminOnly, async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({
        message: "Invalid product ID"
      });
    }

    await prisma.product.update({
      where: { id },
      data: { active: false }
    });

    res.json({
      message: "Product deactivated"
    });

  } catch {
    res.status(404).json({
      message: "Product not found"
    });
  }
});

export default router;
