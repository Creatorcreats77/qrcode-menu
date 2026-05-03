const express = require("express");
const { PrismaClient } = require("@prisma/client");
const { authenticateToken } = require("../middleware/auth");
const { body, validationResult } = require("express-validator");

const router = express.Router();
const prisma = new PrismaClient();

// Create order (public - from customer)
router.post(
  "/",
  [body("tableId").isInt(), body("items").isArray({ min: 1 })],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });

    try {
      const { tableId, items, notes } = req.body;

      // Validate table exists
      const table = await prisma.table.findUnique({ where: { id: tableId } });
      if (!table) return res.status(404).json({ error: "Table not found" });

      // Fetch products and combos
      const productIds = items.filter(i => i.productId).map(i => i.productId);
      const comboIds = items.filter(i => i.comboId).map(i => i.comboId);

      const [products, combos] = await Promise.all([
        prisma.product.findMany({ where: { id: { in: productIds } } }),
        prisma.combo.findMany({ where: { id: { in: comboIds } } })
      ]);

      const productMap = {};
      products.forEach((p) => { productMap[p.id] = p; });
      const comboMap = {};
      combos.forEach((c) => { comboMap[c.id] = c; });

      let total = 0;
      const orderItems = items.map((item) => {
        if (item.comboId) {
          const combo = comboMap[item.comboId];
          if (!combo) throw new Error(`Combo #${item.comboId} not found`);
          const itemTotal = parseFloat(combo.price) * item.quantity;
          total += itemTotal;
          return {
            comboId: item.comboId,
            quantity: item.quantity,
            price: combo.price,
            notes: item.notes || null,
            isGift: item.isGift || false,
          };
        } else {
          const product = productMap[item.productId];
          if (!product) throw new Error(`Product #${item.productId} not found`);
          const itemTotal = parseFloat(product.price) * item.quantity;
          total += itemTotal;
          return {
            productId: item.productId,
            quantity: item.quantity,
            price: product.price,
            notes: item.notes || null,
            isGift: item.isGift || false,
          };
        }
      });

      const { sessionId } = req.body;

      const order = await prisma.order.create({
        data: {
          tableId,
          total,
          notes,
          sessionId: sessionId || null,
          items: { create: orderItems },
        },
        include: {
          items: { 
            include: { 
              product: true,
              combo: true
            } 
          },
          table: true,
        },
      });

      // Update table status
      await prisma.table.update({
        where: { id: tableId },
        data: { status: "occupied" },
      });

      // Emit realtime event
      const io = req.app.get("io");
      io.to("admin").emit("order-received", order);
      io.to(`table-${tableId}`).emit("table-order-updated", order);

      res.status(201).json(order);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to create order" });
    }
  },
);

// Get orders for a table (public)
router.get("/table/:tableId", async (req, res) => {
  try {
    const orders = await prisma.order.findMany({
      where: {
        tableId: parseInt(req.params.tableId),
        status: { notIn: ["cancelled", "delivered"] },
      },
      include: {
        items: { 
          include: { 
            product: true,
            combo: true
          } 
        },
      },
      orderBy: { createdAt: "desc" },
    });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch orders" });
  }
});

// Get all orders (admin)
router.get("/", authenticateToken, async (req, res) => {
  try {
    const { status, tableId, page = 1, limit = 50 } = req.query;
    const where = {};
    if (status) where.status = status;
    if (tableId) where.tableId = parseInt(tableId);

    const orders = await prisma.order.findMany({
      where,
      include: {
        items: { 
          include: { 
            product: true,
            combo: true
          } 
        },
        table: true,
      },
      orderBy: { createdAt: "desc" },
      skip: (parseInt(page) - 1) * parseInt(limit),
      take: parseInt(limit),
    });

    const total = await prisma.order.count({ where });
    res.json({ orders, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch orders" });
  }
});

// Update order status (admin)
router.put("/:id/status", authenticateToken, async (req, res) => {
  try {
    const { status } = req.body;
    const order = await prisma.order.update({
      where: { id: parseInt(req.params.id) },
      data: { status },
      include: {
        items: { 
          include: { 
            product: true,
            combo: true
          } 
        },
        table: true,
      },
    });

    // Emit realtime event
    const io = req.app.get("io");
    io.to(`table-${order.tableId}`).emit("order-status-updated", order);
    io.to("admin").emit("order-status-updated", order);

    res.json(order);
  } catch (error) {
    res.status(500).json({ error: "Failed to update order status" });
  }
});

// Close bill - mark all orders for a table as completed (admin)
router.post(
  "/table/:tableId/close-bill",
  authenticateToken,
  async (req, res) => {
    try {
      const { tableId } = req.params;

      // Update all non-delivered orders to delivered
      await prisma.order.updateMany({
        where: {
          tableId: parseInt(tableId),
          status: { not: "delivered" },
        },
        data: { status: "delivered" },
      });

      // Emit event to clear cart on customer side
      const io = req.app.get("io");
      io.to(`table-${tableId}`).emit("bill-closed");
      io.to("admin").emit("bill-closed", { tableId: parseInt(tableId) });

      res.json({ success: true, message: "Bill closed successfully" });
    } catch (error) {
      res.status(500).json({ error: "Failed to close bill" });
    }
  },
);

module.exports = router;
