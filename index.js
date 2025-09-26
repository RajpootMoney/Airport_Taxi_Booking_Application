import express from 'express';
import { PrismaClient } from '@prisma/client';
import bodyParser from 'body-parser';
import passport from 'passport';
import { Server } from 'socket.io';
import http from 'http';
import cors from 'cors';
import bookingRoutes from './routes/api/driver.js';
import messageRoutes from './routes/api/message.js';

import routes from './routes/index.js';
import configurePassport from './config/passport.js';

const app = express();
const server = http.createServer(app);

// ✅ Setup Socket.io
const io = new Server(server, { cors: { origin: '*' } });

// ✅ Single Prisma Instance
const prisma = new PrismaClient();

// Middleware
app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());

// ✅ CORS Setup
const allowedOrigins = [
  'http://localhost:56993',
  'http://localhost:5173',
  'http://localhost:5174',
  'http://192.168.11.164:5173/',
  'https://192.168.11.164:5173/',
  'http://192.168.11.164:5174/',
  'https://192.168.11.164:5174/',
];
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  })
);

// ✅ Passport Setup
app.use(passport.initialize());
configurePassport(passport);

// ✅ Routes
app.use(routes);

io.on('connection', (socket) => {
  console.log('New user connected:', socket.id);

  socket.on('join', (userId) => {
    socket.leaveAll(); // ✅ Leave all previous rooms to avoid duplicates
    socket.join(userId);
    console.log(`User ${userId} joined room`);
  });

  // Messages ke liye join
  socket.on('joinChat', (bookingId) => {
    socket.leaveAll();
    socket.join(bookingId); // ✅ Unique room for chat messages
    console.log(`User joined chat room: ${bookingId}`);
  });

  // Real-time Message Emit
  socket.on('sendMessage', (data) => {
    console.log('Message sent:', data);
    io.to(data.bookingId).emit('new-message', data); // ✅ Emit to Chat Room
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

// ✅ Routes with Socket.IO instance passed
app.use('/api/booking', bookingRoutes(io));
console.log('HIT');
app.use('/api/booking', messageRoutes(io));

// ✅ Graceful Shutdown
process.on('SIGINT', async () => {
  await prisma.$disconnect();
  console.log('Prisma disconnected');
  process.exit(0);
});

const port = process.env.PORT || 5000;
server.listen(port, () => console.log(`Server running on port: ${port}`));
