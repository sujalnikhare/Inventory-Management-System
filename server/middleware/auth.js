// middleware/auth.js
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const auth = async (req, res, next) => {
  try {
    // Get token from multiple possible sources
    let token = req.header('Authorization')?.replace('Bearer ', '');
    
    // Also check x-auth-token header for compatibility
    if (!token) {
      token = req.header('x-auth-token');
    }
    
    // Check if token exists
    if (!token) {
      console.log('❌ Auth Middleware: No token provided');
      return res.status(401).json({ 
        success: false,
        message: 'Authentication required. Please login first.' 
      });
    }

    console.log('🔑 Auth Middleware: Token found');

    // Verify JWT token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    
    if (!decoded || !decoded.userId) {
      console.log('❌ Auth Middleware: Invalid token structure');
      return res.status(401).json({ 
        success: false,
        message: 'Invalid authentication token' 
      });
    }

    console.log(`🔑 Auth Middleware: Token decoded for user ID: ${decoded.userId}`);

    // Find user in database
    const user = await User.findById(decoded.userId);

    if (!user) {
      console.log(`❌ Auth Middleware: User not found for ID: ${decoded.userId}`);
      return res.status(401).json({ 
        success: false,
        message: 'User account not found. Please register or contact support.' 
      });
    }

    // Attach user object to request (excluding password)
    const userObject = user.toObject();
    delete userObject.password;
    
    req.user = userObject;
    req.token = token;
    
    console.log(`✅ Auth Middleware: User authenticated - ${user.email} (${user.role})`);
    next();
    
  } catch (error) {
    console.error('❌ Auth Middleware Error:', {
      name: error.name,
      message: error.message,
      stack: error.stack
    });

    let errorMessage = 'Authentication failed';
    let statusCode = 401;

    // Handle specific JWT errors
    if (error.name === 'TokenExpiredError') {
      errorMessage = 'Your session has expired. Please login again.';
    } else if (error.name === 'JsonWebTokenError') {
      errorMessage = 'Invalid authentication token. Please login again.';
    } else if (error.name === 'NotBeforeError') {
      errorMessage = 'Token not yet valid. Please check your system clock.';
    } else {
      // For database or other errors
      errorMessage = 'Authentication server error. Please try again.';
      statusCode = 500;
    }

    res.status(statusCode).json({ 
      success: false,
      message: errorMessage,
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

module.exports = auth;










