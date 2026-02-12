const express = require('express');
const router = express.Router();
const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const auth = require('../middleware/auth');

// ==================== USER ROUTES ====================

// POST /api/auth/register - User registration
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, address, phone } = req.body;

    // Validation
    if (!name || !email || !password || !address) {
      return res.status(400).json({
        success: false,
        message: 'All fields are required: name, email, password, address'
      });
    }

    // Validate password length
    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long'
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(409).json({ 
        success: false,
        message: 'User already exists with this email' 
      });
    }

    // Create new user (default role: 'user')
    // Password will be hashed by User model's pre('save') hook
    const newUser = new User({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password: password, // Plain password - will be hashed by pre('save') hook
      address: address.trim(),
      phone: phone || '',
      role: 'user'
    });

    // Save user to database (password hashing happens here)
    await newUser.save();
    
    // Create JWT token for auto-login after registration
    const token = jwt.sign(
      { userId: newUser._id, role: newUser.role },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '24h' }
    );
    
    console.log(`✅ User registered successfully: ${newUser.email}`);
    
    // Return success response
    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        address: newUser.address,
        phone: newUser.phone,
        role: newUser.role,
        createdAt: newUser.createdAt
      },
      token: token
    });

  } catch (error) {
    console.error('❌ Registration error:', error);
    
    // Handle validation errors from schema
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ 
        success: false,
        message: 'Validation failed',
        errors: errors
      });
    }
    
    // Handle duplicate key error
    if (error.code === 11000) {
      return res.status(409).json({ 
        success: false,
        message: 'User already exists with this email'
      });
    }
    
    res.status(500).json({ 
      success: false,
      message: 'Server error during registration',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// POST /api/auth/login - User login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({ 
        success: false,
        message: 'Email and password are required' 
      });
    }

    // Find user
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(400).json({ 
        success: false,
        message: 'Invalid email or password' 
      });
    }

    // Check password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(400).json({ 
        success: false,
        message: 'Invalid email or password' 
      });
    }

    // Create JWT token
    const token = jwt.sign(
      { userId: user._id, role: user.role },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '24h' }
    );

    // Login successful
    res.json({
      success: true,
      message: 'Login successful',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        address: user.address,
        phone: user.phone,
        role: user.role,
        createdAt: user.createdAt
      },
      token: token
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error during login',
      error: error.message 
    });
  }
});

// ==================== ADMIN ROUTES ====================

// POST /api/auth/admin/login - Admin login (checks role)
router.post('/admin/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({ 
        success: false,
        message: 'Email and password are required' 
      });
    }

    // Find user
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(400).json({ 
        success: false,
        message: 'Invalid email or password' 
      });
    }

    // Check if user is admin
    if (user.role !== 'admin') {
      return res.status(403).json({ 
        success: false,
        message: 'Access denied. Admin privileges required.' 
      });
    }

    // Check password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(400).json({ 
        success: false,
        message: 'Invalid email or password' 
      });
    }

    // Create JWT token
    const token = jwt.sign(
      { userId: user._id, role: user.role },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '24h' }
    );

    // Login successful
    res.json({
      success: true,
      message: 'Admin login successful',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        address: user.address,
        phone: user.phone,
        role: user.role,
        createdAt: user.createdAt
      },
      token: token
    });

  } catch (error) {
    console.error('Admin login error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error during admin login',
      error: error.message 
    });
  }
});

// POST /api/auth/admin/register - Admin registration (protected)
router.post('/admin/register', auth, async (req, res) => {
  try {
    console.log('=== ADMIN REGISTER REQUEST START ===');
    
    // Only allow admins to create admin accounts
    if (!req.user) {
      console.log('❌ ERROR: No user authenticated');
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please login as admin first.'
      });
    }
    
    // Check if current user is admin
    // req.user is the full user object from middleware
    if (req.user.role !== 'admin') {
      console.log(`❌ ERROR: User is not admin. Role: ${req.user.role}`);
      return res.status(403).json({
        success: false,
        message: 'Only admins can create admin accounts.'
      });
    }

    const { name, email, password, address, phone, secretKey } = req.body;

    // Validation
    if (!name || !email || !password || !address || !secretKey) {
      console.log('❌ ERROR: Missing required fields');
      return res.status(400).json({
        success: false,
        message: 'All fields are required: name, email, password, address, secretKey'
      });
    }

    // Validate password length
    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long'
      });
    }

    // Validate secret key
    if (secretKey !== 'ADMIN_SECRET_2024') {
      console.log('❌ ERROR: Invalid secret key provided');
      return res.status(403).json({
        success: false,
        message: 'Invalid admin secret key'
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      console.log(`❌ ERROR: User already exists with email: ${email}`);
      return res.status(409).json({ 
        success: false,
        message: 'User already exists with this email' 
      });
    }

    // Create new admin user
    // Password will be hashed by User model's pre('save') hook
    const newUser = new User({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password: password, // Plain password - will be hashed by pre('save') hook
      address: address.trim(),
      phone: phone || '',
      role: 'admin'
    });

    // Save user to database (password hashing happens here)
    await newUser.save();
    console.log(`✅ New admin user saved to database: ${newUser.email}`);
    
    // Return success response
    console.log('=== ADMIN REGISTER REQUEST END - SUCCESS ===');
    res.status(201).json({
      success: true,
      message: 'Admin account created successfully',
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        address: newUser.address,
        phone: newUser.phone,
        role: newUser.role,
        createdAt: newUser.createdAt
      }
    });

  } catch (error) {
    console.error('❌ Admin registration error:', error);
    
    // Handle validation errors from schema
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ 
        success: false,
        message: 'Validation failed',
        errors: errors
      });
    }
    
    // Handle duplicate key error
    if (error.code === 11000) {
      return res.status(409).json({ 
        success: false,
        message: 'User already exists with this email'
      });
    }
    
    res.status(500).json({ 
      success: false,
      message: 'Server error during admin registration',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// ==================== PROFILE ROUTES ====================

// GET /api/auth/profile - Get user profile (protected)
router.get('/profile', auth, async (req, res) => {
  try {
    // Fetch the complete user data from database using userId from token
    const user = await User.findById(req.user.userId).select('-password');
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        address: user.address,
        phone: user.phone,
        role: user.role,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
      }
    });
  } catch (error) {
    console.error('Profile error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error while fetching profile',
      error: error.message 
    });
  }
});

// PUT /api/auth/profile - Update user profile (protected)
router.put('/profile', auth, async (req, res) => {
  try {
    const { name, address, phone } = req.body;
    
    console.log('Profile update request:', {
      userId: req.user.userId,
      updateData: req.body
    });

    // Find user
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Update fields if provided
    if (name !== undefined) user.name = name;
    if (address !== undefined) user.address = address;
    if (phone !== undefined) user.phone = phone;

    // Save updated user
    await user.save();
    
    console.log('Profile updated successfully for user:', user.email);

    // Return updated user (without password)
    const updatedUser = await User.findById(req.user.userId).select('-password');
    
    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        address: updatedUser.address,
        phone: updatedUser.phone,
        role: updatedUser.role,
        createdAt: updatedUser.createdAt,
        updatedAt: updatedUser.updatedAt
      }
    });

  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error while updating profile',
      error: error.message 
    });
  }
});

// GET /api/auth/check - Check if user is authenticated
router.get('/check', auth, async (req, res) => {
  try {
    // Fetch user data from database
    const user = await User.findById(req.user.userId).select('-password');
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      authenticated: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        address: user.address,
        phone: user.phone,
        role: user.role,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    console.error('Auth check error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during authentication check',
      error: error.message
    });
  }
});

// GET /api/auth/users - Get all users (admin only)
router.get('/users', auth, async (req, res) => {
  try {
    // Check if user is admin
    const user = await User.findById(req.user.userId);
    if (!user || user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin privileges required.'
      });
    }

    // Get all users (without passwords)
    const users = await User.find().select('-password');
    
    res.json({
      success: true,
      count: users.length,
      users: users
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching users',
      error: error.message
    });
  }
});

module.exports = router;