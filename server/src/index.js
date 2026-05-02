require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  }
});

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// Make socket.io available to routes
app.use((req, res, next) => {
  req.io = io;
  next();
});

// Basic Health Check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'OrderLayer API is running' });
});

// Placeholder for routes
app.use('/api/auth', require('./routes/auth'));
// app.use('/api/users', require('./routes/users'));
// app.use('/api/restaurants', require('./routes/restaurants'));
app.use('/api/menu', require('./routes/menu'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/staff', require('./routes/staff'));
app.use('/api/inventory', require('./routes/inventory'));
app.use('/api/tenant', require('./routes/tenant'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/transactions', require('./routes/transactions'));
app.use('/api/tables', require('./routes/tables'));

// Socket.io setup
io.on('connection', (socket) => {
  console.log('A user connected:', socket.id);

  // Users join a room based on their tenant_id to receive tenant-specific updates
  socket.on('join_tenant', (tenantId) => {
    socket.join(`tenant_${tenantId}`);
    console.log(`Socket ${socket.id} joined room tenant_${tenantId}`);
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
