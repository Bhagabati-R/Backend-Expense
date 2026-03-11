const jwt = require('jsonwebtoken');
const connectDB = require('../config/db');

const protect = async (req, res, next) => {
  let token;

  // Check if JWT_SECRET is configured
  if (!process.env.JWT_SECRET) {
    return res.status(500).json({ message: 'Server configuration error: JWT_SECRET not set' });
  }

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      // Ensure database connection
      await connectDB();
      
      // Get token from header (Format: "Bearer <token>")
      token = req.headers.authorization.split(' ')[1];

      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Add user info to request object
      // We only store the user id in the token payload to keep it lightweight
      req.user = { id: decoded.id };

      next();
    } catch (error) {
      res.status(401).json({ message: 'Not authorized, token failed' });
    }
  }

  if (!token) {
    res.status(401).json({ message: 'Not authorized, no token provided' });
  }
};

module.exports = protect;
