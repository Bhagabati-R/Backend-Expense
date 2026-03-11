const express = require('express');
const cors = require('cors');
require('dotenv').config();

const connectDB = require('./config/db');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware — allow all origins for deployed + local access
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/expenses', require('./routes/expenseRoutes'));
app.use('/api/ai', require('./routes/aiRoutes'));
app.use('/api/goals', require('./routes/goalRoutes'));
app.use('/api/subscriptions', require('./routes/subscriptionRoutes'));

// Root endpoint - redirect to health check
app.get('/', (req, res) => {
  res.redirect('/api/health');
});

// Basic health check endpoint
app.get('/api/health', async (req, res) => {
  try {
    await connectDB();
    const mongoose = require('mongoose');
    const readyState = mongoose.connection.readyState;
    
    // 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
    const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
    
    if (readyState === 1) {
      res.json({
        status: 'ok',
        message: 'Server is running',
        database: 'MongoDB connected',
        connectionState: states[readyState]
      });
    } else {
      res.status(500).json({ 
        status: 'error', 
        message: 'Database connection failed',
        connectionState: states[readyState],
        hasMongoUri: !!process.env.MONGODB_URI
      });
    }
  } catch (error) {
    res.status(500).json({ 
      status: 'error', 
      message: 'Database connection failed',
      error: error.message 
    });
  }
});

// Only start the HTTP server when running locally (not on Vercel serverless)
if (process.env.NODE_ENV !== 'production') {
  connectDB().then(() => {
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  });
}

// Export for Vercel serverless
module.exports = app;
