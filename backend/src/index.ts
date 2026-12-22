import express from 'express';
import http from 'http';
import cors from 'cors';
import dotenv from 'dotenv';
import { Server } from 'socket.io';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

dotenv.config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST', 'PATCH'] },
});

const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || 'tableturn_super_secret_2026';

app.use(cors());
app.use(express.json());

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', message: 'TableTurn Dhaba API running' });
});

// 1. Auth: Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

    const token = jwt.sign(
      { userId: user.id, role: user.role, dhabaId: user.dhabaId },
      JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role, dhabaId: user.dhabaId },
    });
  } catch (err) {
    res.status(500).json({ error: 'Login failed' });
  }
});

// 2. Dhaba: Get tables & menu
app.get('/api/dhabas/:dhabaId/data', async (req, res) => {
  try {
    const { dhabaId } = req.params;
    const [tables, menuItems] = await Promise.all([
      prisma.table.findMany({ where: { dhabaId }, orderBy: { number: 'asc' } }),
      prisma.menuItem.findMany({ where: { dhabaId, available: true } }),
    ]);
    res.json({ tables, menuItems });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load dhaba data' });
  }
});

// 3. Captain: Place Order (+ emit real-time to Kitchen)
app.post('/api/orders', async (req, res) => {
  try {
    const { dhabaId, tableId, items } = req.body; // items: [{ menuItemId, quantity, price }]
    const total = items.reduce((sum: number, item: any) => sum + item.price * item.quantity, 0);

    const order = await prisma.order.create({
      data: {
        dhabaId,
        tableId,
        total,
        status: 'PENDING',
        items: {
          create: items.map((item: any) => ({
            menuItemId: item.menuItemId,
            quantity: item.quantity,
            price: item.price,
          })),
        },
      },
      include: {
        table: true,
        items: { include: { menuItem: true } },
      },
    });

    io.emit('new_order', order);
    res.status(201).json(order);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create order' });
  }
});

// 4. Kitchen: Get all active orders
app.get('/api/orders', async (req, res) => {
  try {
    const orders = await prisma.order.findMany({
      where: { status: { in: ['PENDING', 'PREPARING', 'READY'] } },
      include: {
        table: true,
        items: { include: { menuItem: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

// 5. Kitchen: Update Order Status (+ emit real-time update)
app.patch('/api/orders/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const order = await prisma.order.update({
      where: { id },
      data: { status },
      include: {
        table: true,
        items: { include: { menuItem: true } },
      },
    });

    io.emit('order_updated', order);
    res.json(order);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update status' });
  }
});

io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  socket.on('disconnect', () => console.log('Client disconnected:', socket.id));
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});