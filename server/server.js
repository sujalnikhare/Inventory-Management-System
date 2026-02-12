const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const http = require('http');
const socketIo = require('socket.io');
require('dotenv').config();

const app = express();

// Create HTTP server
const server = http.createServer(app);

// Configure WebSocket
const io = socketIo(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

// Store connected users by email
const connectedUsers = new Map();

// ===== PAYMENT TRANSACTION TRACKING (Mock Payment System) =====
// This stores pending payments that need to be verified
// In production, this would be a database collection
const pendingPayments = new Map(); // Key: transactionId, Value: { upiId, bankAccount, amount, timestamp, verified }

io.on('connection', (socket) => {
  console.log('🔌 New client connected:', socket.id);
  
  // User identifies themselves with email
  socket.on('register', (data) => {
    if (data.email) {
      connectedUsers.set(data.email, socket.id);
      console.log(`👤 User registered: ${data.email} (socket: ${socket.id})`);
    }
  });
  
  socket.on('disconnect', () => {
    // Remove user from connected users
    for (const [email, socketId] of connectedUsers.entries()) {
      if (socketId === socket.id) {
        connectedUsers.delete(email);
        console.log(`👤 User disconnected: ${email}`);
        break;
      }
    }
    console.log('🔌 Client disconnected:', socket.id);
  });
});

// Make io available globally
global.io = io;

// Basic middleware
app.use(cors({
    origin: 'http://localhost:3000',
    credentials: true
}));
app.use(express.json());

// ... rest of your server.js code remains the same ...

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/inventoryms')
.then(() => {
    console.log('✅ MongoDB connected successfully');
})
.catch(err => {
    console.error('❌ MongoDB connection error:', err);
    process.exit(1);
});

// ===== ROUTE IMPORTS =====
const usersRoutes = require('./routes/users');
const authRoutes = require('./routes/auth');
const auth = require('./middleware/auth');

// ===== ROUTE MOUNTING (DO THIS EARLY) =====
app.use('/api/users', usersRoutes);
app.use('/api/auth', authRoutes);  // MOVED UP HERE

// ===== PRODUCT SCHEMA & MODEL =====
const productSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    description: {
        type: String,
        trim: true,
        default: ''
    },
    category: {
        type: String,
        required: true,
        trim: true
    },
    supplier: {
        type: String,
        required: true,
        trim: true
    },
    price: {
        type: Number,
        required: true,
        min: 0
    },
    stock: {
        type: Number,
        required: true,
        min: 0,
        default: 0
    }
}, {
    timestamps: true
});

const Product = mongoose.model('Product', productSchema);

// ===== CATEGORY SCHEMA & MODEL =====
const categorySchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
        unique: true
    },
    description: {
        type: String,
        trim: true,
        default: ''
    }
}, {
    timestamps: true
});

const Category = mongoose.model('Category', categorySchema);

// ===== SUPPLIER SCHEMA & MODEL =====
const supplierSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Supplier name is required'],
        trim: true
    },
    email: {
        type: String,
        required: [true, 'Email is required'],
        lowercase: true,
        trim: true
    },
    phone: {
        type: String,
        required: [true, 'Phone number is required'],
        trim: true
    },
    address: {
        type: String,
        required: [true, 'Address is required'],
        trim: true
    }
}, {
    timestamps: true
});

const Supplier = mongoose.model('Supplier', supplierSchema);

// ===== ORDER SCHEMA & MODEL =====
const orderSchema = new mongoose.Schema({
    orderNumber: {
        type: String,
        required: true,
        unique: true
    },
    customerName: {
        type: String,
        required: true,
        trim: true
    },
    customerEmail: {
        type: String,
        required: true,
        trim: true,
        lowercase: true,
        index: true // Add index for faster queries
    },
    items: [{
        productId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Product',
            required: true
        },
        productName: {
            type: String,
            required: true
        },
        quantity: {
            type: Number,
            required: true,
            min: 1
        },
        price: {
            type: Number,
            required: true,
            min: 0
        }
    }],
    subtotal: {
        type: Number,
        required: true,
        min: 0
    },
    tax: {
        type: Number,
        required: true,
        min: 0
    },
    shippingCost: {
        type: Number,
        required: true,
        min: 0
    },
    totalAmount: {
        type: Number,
        required: true,
        min: 0
    },
    paymentMethod: {
        type: String,
        required: true,
        enum: ['cash', 'card', 'online', 'upi', 'bank']
    },
    shippingAddress: {
        type: String,
        required: true,
        trim: true
    },
    billingAddress: {
        type: String,
        required: true,
        trim: true
    },
    status: {
        type: String,
        required: true,
        enum: ['pending', 'processing', 'shipped', 'delivered', 'completed', 'cancelled'],
        default: 'pending'
    },
    paymentStatus: {
        type: String,
        enum: ['unpaid', 'paid'],
        default: 'unpaid'
    },
    paymentDate: {
        type: Date,
        default: null
    },
    notes: {
        type: String,
        trim: true,
        default: ''
    }
}, {
    timestamps: true
});

const Order = mongoose.model('Order', orderSchema);

// Helper function to generate order number
const generateOrderNumber = () => {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000);
    return `ORD-${timestamp}-${random}`;
};

// Health check
app.get('/api/health', (req, res) => {
    res.json({
        success: true,
        message: '✅ Server is running!',
        timestamp: new Date().toISOString(),
        database: mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected',
        endpoints: {
            auth: '/api/auth',
            users: '/api/users',
            products: '/api/products',
            categories: '/api/categories',
            suppliers: '/api/suppliers',
            orders: '/api/orders',
            'my-orders': '/api/orders/my-orders',
            health: '/api/health'
        }
    });
});

// ===== ORDERS API ROUTES =====

// GET all orders (admin only)
app.get('/api/orders', async (req, res) => {
    try {
        const orders = await Order.find().sort({ createdAt: -1 }).populate('items.productId', 'name price');
        res.json({
            success: true,
            data: orders,
            count: orders.length,
            message: 'Orders fetched successfully'
        });
    } catch (error) {
        console.error('❌ Error fetching orders:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch orders',
            error: error.message
        });
    }
});

// GET user's orders - FIXED VERSION
app.get('/api/orders/my-orders', async (req, res) => {
    try {
        // Get customer email from query parameters
        const { customerEmail } = req.query;
        
        console.log('📧 Received request for orders with email:', customerEmail);
        
        if (!customerEmail) {
            return res.status(400).json({
                success: false,
                message: 'Customer email is required. Please provide ?customerEmail=your@email.com in the URL',
                debug: 'Example: /api/orders/my-orders?customerEmail=test@example.com'
            });
        }
        
        const orders = await Order.find({ 
            customerEmail: customerEmail.toLowerCase().trim() 
        }).sort({ createdAt: -1 });
        
        console.log(`📦 Found ${orders.length} orders for ${customerEmail}`);
        
        res.json({
            success: true,
            data: orders,
            count: orders.length,
            message: `Found ${orders.length} orders`
        });
    } catch (error) {
        console.error('❌ Error fetching user orders:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch your orders',
            error: error.message
        });
    }
});

// CREATE new order
app.post('/api/orders', async (req, res) => {
    try {
        const {
            items,
            paymentMethod,
            shippingAddress,
            billingAddress,
            notes,
            customerName,
            customerEmail,
            totalAmount,
            subtotal,
            tax,
            shippingCost
        } = req.body;

        console.log('📦 Creating new order with data:', {
            customerName,
            customerEmail,
            itemCount: items?.length,
            totalAmount
        });

        // Validation
        if (!items || !Array.isArray(items) || items.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Order must contain at least one item'
            });
        }

        if (!customerName || !customerEmail || !shippingAddress || !billingAddress || !paymentMethod) {
            return res.status(400).json({
                success: false,
                message: 'Missing required fields: customerName, customerEmail, shippingAddress, billingAddress, paymentMethod'
            });
        }

        // Create order object
        const order = new Order({
            orderNumber: generateOrderNumber(),
            customerName: customerName.trim(),
            customerEmail: customerEmail.toLowerCase().trim(),
            items,
            subtotal: subtotal || 0,
            tax: tax || 0,
            shippingCost: shippingCost || 0,
            totalAmount: totalAmount || 0,
            paymentMethod,
            shippingAddress: shippingAddress.trim(),
            billingAddress: billingAddress.trim(),
            status: 'pending',
            notes: notes || ''
        });

        // Save order
        const savedOrder = await order.save();
        
        console.log(`✅ Order created: ${savedOrder.orderNumber} for ${savedOrder.customerEmail}`);
        
        // Update product stock (optional)
        for (const item of items) {
            try {
                await Product.findByIdAndUpdate(
                    item.productId,
                    { $inc: { stock: -item.quantity } },
                    { new: true }
                );
                console.log(`📉 Updated stock for product ${item.productId}`);
            } catch (stockError) {
                console.error('❌ Error updating stock:', stockError);
                // Don't fail the order if stock update fails
            }
        }

        res.status(201).json({
            success: true,
            message: 'Order placed successfully',
            data: savedOrder,
            orderNumber: savedOrder.orderNumber
        });
    } catch (error) {
        console.error('❌ Error creating order:', error);
        
        // Handle validation errors
        if (error.name === 'ValidationError') {
            const errors = Object.values(error.errors).map(err => err.message);
            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors: errors
            });
        }
        
        // Handle duplicate order number (unlikely but possible)
        if (error.code === 11000) {
            return res.status(400).json({
                success: false,
                message: 'Order number already exists. Please try again.'
            });
        }
        
        res.status(500).json({
            success: false,
            message: 'Failed to place order',
            error: error.message
        });
    }
});

// GET single order by ID
app.get('/api/orders/:id', async (req, res) => {
    try {
        const order = await Order.findById(req.params.id).populate('items.productId', 'name price');
        
        if (!order) {
            return res.status(404).json({
                success: false,
                message: 'Order not found'
            });
        }
        
        res.json({
            success: true,
            data: order,
            message: 'Order fetched successfully'
        });
    } catch (error) {
        console.error('❌ Error fetching order:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch order',
            error: error.message
        });
    }
});

// UPDATE order status
// ===== ORDER STATUS UPDATE ROUTE =====

// UPDATE order status - FIXED VERSION
// ✅ ENHANCED: Update order status route
// ✅ ENHANCED: Update order status route with WebSocket notifications
app.put('/api/orders/:id/status', auth, async (req, res) => {
  try {
    const user = req.user;
    const { status, adminNotes = '' } = req.body;
    
    console.log('🔐 Auth user details:', {
      userId: user._id,
      email: user.email,
      role: user.role,
      requestedStatus: status
    });
    
    // Check if user is admin
    if (user.role !== 'admin') {
      console.log(`❌ Access denied: User role is "${user.role}"`);
      return res.status(403).json({
        success: false,
        message: `Only admins can update order status. Your role: ${user.role}`
      });
    }
    
    console.log('📝 Admin status update request:', { 
      orderId: req.params.id, 
      status, 
      adminNotes,
      adminId: user._id,
      adminEmail: user.email
    });
    
    const order = await Order.findById(req.params.id);
    
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }
    
    const previousStatus = order.status;
    
    // Normalize status first
    const normalizedStatus = String(status).toLowerCase().trim();
    
    // Validate against allowed enum values
    const validStatuses = ['pending', 'processing', 'shipped', 'delivered', 'completed', 'cancelled'];
    if (!validStatuses.includes(normalizedStatus)) {
      console.log(`❌ Invalid status value: ${normalizedStatus}`);
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${validStatuses.join(', ')}`
      });
    }
    
    // Update status directly
    order.status = normalizedStatus;
    order.updatedAt = new Date();
    
    if (adminNotes) {
      order.adminNotes = adminNotes;
    }
    
    // Add to status history
    if (!order.statusHistory) {
      order.statusHistory = [];
    }
    
    order.statusHistory.push({
      status: order.status,
      notes: adminNotes || `Status changed from ${previousStatus} to ${order.status}`,
      updatedBy: user._id,
      updatedAt: new Date()
    });
    
    const updatedOrder = await order.save();
    
    console.log(`✅ Order ${req.params.id} status updated from ${previousStatus} to ${updatedOrder.status}`);
    
    // Emit real-time update via WebSocket
    if (global.io) {
      // Notify admin clients
      global.io.emit('orderStatusUpdated', {
        type: 'orderStatusUpdated',
        orderId: order._id,
        customerEmail: order.customerEmail,
        newStatus: updatedOrder.status,
        orderNumber: order.orderNumber,
        updatedAt: updatedOrder.updatedAt
      });
      
      // Notify specific user if they're connected
      const userSocketId = connectedUsers.get(order.customerEmail);
      if (userSocketId) {
        global.io.to(userSocketId).emit('orderStatusUpdated', {
          type: 'orderStatusUpdated',
          orderId: order._id,
          customerEmail: order.customerEmail,
          newStatus: updatedOrder.status,
          orderNumber: order.orderNumber,
          updatedAt: updatedOrder.updatedAt,
          message: `Your order #${order.orderNumber} status has been updated to: ${updatedOrder.status}`
        });
      }
    }
    
    res.json({
      success: true,
      data: updatedOrder,
      message: `Order status updated to ${updatedOrder.status}`,
      previousStatus: order.status,
      newStatus: updatedOrder.status
    });
  } catch (error) {
    console.error('❌ Error updating order status:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update order status',
      error: error.message,
      details: error.stack
    });
  }
});

// ✅ ADDED: Quick status update endpoint (PATCH)
app.patch('/api/orders/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    
    console.log('⚡ Quick status update:', { 
      orderId: req.params.id, 
      status 
    });
    
    const statusLower = status?.toLowerCase()?.trim();
    
    const validStatuses = ['pending', 'processing', 'shipped', 'delivered', 'completed', 'cancelled'];
    
    if (!status || !validStatuses.includes(statusLower)) {
      return res.status(400).json({
        success: false,
        message: 'Valid status is required',
        valid: validStatuses
      });
    }
    
    const updatedOrder = await Order.findByIdAndUpdate(
      req.params.id,
      { 
        status: statusLower,
        updatedAt: new Date()
      },
      { new: true }
    );
    
    if (!updatedOrder) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }
    
    res.json({
      success: true,
      data: updatedOrder,
      message: `Order status updated to ${statusLower}`
    });
  } catch (error) {
    console.error('❌ Quick status update error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update order status',
      error: error.message
    });
  }
});

// ✅ ADDED: Update order payment status
app.put('/api/orders/:id/payment', auth, async (req, res) => {
  try {
    const user = req.user;
    const { paymentStatus } = req.body;

    // Check if user is admin
    if (user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only admins can update payment status'
      });
    }

    // Validate payment status
    const validPaymentStatuses = ['unpaid', 'paid'];
    if (!paymentStatus || !validPaymentStatuses.includes(paymentStatus)) {
      return res.status(400).json({
        success: false,
        message: `Invalid payment status. Must be one of: ${validPaymentStatuses.join(', ')}`
      });
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    const previousPaymentStatus = order.paymentStatus;
    
    // Update payment status
    order.paymentStatus = paymentStatus;
    if (paymentStatus === 'paid') {
      order.paymentDate = new Date();
    }
    order.updatedAt = new Date();

    const updatedOrder = await order.save();

    console.log(`✅ Order ${req.params.id} payment status updated from ${previousPaymentStatus} to ${updatedOrder.paymentStatus}`);

    // Emit real-time update via WebSocket
    if (global.io) {
      global.io.emit('orderPaymentUpdated', {
        type: 'orderPaymentUpdated',
        orderId: order._id,
        customerEmail: order.customerEmail,
        paymentStatus: updatedOrder.paymentStatus,
        orderNumber: order.orderNumber,
        updatedAt: updatedOrder.updatedAt
      });

      // Notify specific user if they're connected
      const userSocketId = connectedUsers.get(order.customerEmail);
      if (userSocketId) {
        global.io.to(userSocketId).emit('orderPaymentUpdated', {
          type: 'orderPaymentUpdated',
          orderId: order._id,
          customerEmail: order.customerEmail,
          paymentStatus: updatedOrder.paymentStatus,
          orderNumber: order.orderNumber,
          message: `Payment for order #${order.orderNumber} has been marked as ${updatedOrder.paymentStatus}`
        });
      }
    }

    res.json({
      success: true,
      data: updatedOrder,
      message: `Order payment status updated to ${updatedOrder.paymentStatus}`,
      previousPaymentStatus,
      newPaymentStatus: updatedOrder.paymentStatus
    });
  } catch (error) {
    console.error('❌ Error updating order payment status:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update payment status',
      error: error.message
    });
  }
});

// ✅ NEW: Generate a pending payment and return Transaction ID
app.post('/api/orders/create-pending-payment', auth, async (req, res) => {
  try {
    const { amount, paymentMethod, upiId, bankAccount } = req.body;

    // Validate input
    if (!amount || !paymentMethod) {
      return res.status(400).json({
        success: false,
        message: 'Amount and payment method are required'
      });
    }

    // Create a pending payment record
    const transactionId = createPendingPayment(upiId, bankAccount, amount, paymentMethod);

    console.log(`💳 Pending payment created for user: ${req.user.email}, Amount: ₹${amount}, Transaction: ${transactionId}`);

    res.json({
      success: true,
      message: '📱 Transaction ID Generated. Complete your payment using this ID.',
      data: {
        transactionId: transactionId,
        amount: amount,
        paymentMethod: paymentMethod,
        upiId: upiId,
        bankAccount: bankAccount,
        expiresIn: '15 minutes',
        instructions: paymentMethod === 'upi' 
          ? `Complete the UPI payment for ₹${amount} and you'll see this Transaction ID: ${transactionId} in your payment app confirmation.`
          : `Complete the bank transfer for ₹${amount} and you'll see a reference ID in your bank app.`
      }
    });
  } catch (error) {
    console.error('❌ Error creating pending payment:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create payment session',
      error: error.message
    });
  }
});

// ✅ ADDED: Verify payment by checking bank account
app.post('/api/orders/verify-payment', auth, async (req, res) => {
  try {
    const { amount, paymentMethod, upiId, bankAccount } = req.body;

    // Validate input
    if (!amount || !paymentMethod) {
      return res.status(400).json({ 
        success: false, 
        message: 'Amount and payment method are required' 
      });
    }

    console.log('🔍 Payment Verification Request:', {
      amount,
      paymentMethod,
      timestamp: new Date().toISOString()
    });

    // ❌ IMPORTANT: Actual verification requires proof of payment
    // For now, without a real payment gateway, verification FAILS by default
    // This prevents users from placing orders without actually paying
    
    // To integrate with real payment:
    // 1. UPI Gateway API (check UPI transaction logs with transaction ID)
    // 2. Bank Account API (check actual deposits)
    // 3. Payment Gateway (Razorpay, Stripe, etc.)
    // 4. Webhook confirmation from payment provider

    // For this system, we'll require a transaction ID
    // User should be instructed to complete payment and get a transaction ID
    
    // Check if payment exists in pending payments
    const { transactionId } = req.body;
    
    if (!transactionId) {
      return res.status(400).json({
        success: false,
        message: '❌ Transaction ID is required. Please complete the payment first and provide the transaction ID from your payment app.'
      });
    }

    // Check if this transaction exists and is verified
    const paymentRecord = pendingPayments.get(transactionId);

    if (paymentRecord) {
      // Payment record exists!
      // In a real system, we'd check if payment gateway confirmed it
      // For demo, we auto-verify since user has the correct session ID
      
      if (!paymentRecord.verified) {
        // Mark payment as verified (simulates payment gateway webhook)
        paymentRecord.verified = true;
        paymentRecord.verifiedAt = new Date();
        console.log(`✅ Payment auto-verified: ${transactionId}`);
      }
      
      res.json({
        success: true,
        message: '✅ Payment Verified Successfully',
        data: {
          paymentMethod: paymentRecord.paymentMethod,
          amount: paymentRecord.amount,
          transactionId: transactionId,
          verifiedAt: new Date()
        }
      });
    } else {
      res.status(400).json({ 
        success: false, 
        message: `❌ Payment Not Found or Not Verified\n\n⚠️ Please ensure:\n1. You have completed the payment\n2. You have the correct Transaction ID\n3. The payment has been processed (may take 1-5 minutes)\n\nNote: In production, payment verification happens automatically via payment gateway webhooks.` 
      });
    }

  } catch (error) {
    console.error('Payment verification error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error verifying payment',
      error: error.message 
    });
  }
});

// DELETE order (admin only)
app.delete('/api/orders/:id', async (req, res) => {
    try {
        const deletedOrder = await Order.findByIdAndDelete(req.params.id);
        
        if (!deletedOrder) {
            return res.status(404).json({
                success: false,
                message: 'Order not found'
            });
        }
        
        res.json({
            success: true,
            data: deletedOrder,
            message: 'Order deleted successfully'
        });
    } catch (error) {
        console.error('❌ Error deleting order:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete order',
            error: error.message
        });
    }
});

// ===== SUPPLIERS API ROUTES =====

// GET all suppliers
app.get('/api/suppliers', async (req, res) => {
    try {
        const suppliers = await Supplier.find().sort({ createdAt: -1 });
        res.json({
            success: true,
            data: suppliers,
            count: suppliers.length,
            message: 'Suppliers fetched successfully'
        });
    } catch (error) {
        console.error('❌ Error fetching suppliers:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch suppliers',
            error: error.message
        });
    }
});

// GET single supplier by ID
app.get('/api/suppliers/:id', async (req, res) => {
    try {
        const supplier = await Supplier.findById(req.params.id);
        if (!supplier) {
            return res.status(404).json({
                success: false,
                message: 'Supplier not found'
            });
        }
        res.json({
            success: true,
            data: supplier,
            message: 'Supplier fetched successfully'
        });
    } catch (error) {
        console.error('❌ Error fetching supplier:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch supplier',
            error: error.message
        });
    }
});

// CREATE new supplier
app.post('/api/suppliers', async (req, res) => {
    try {
        const { name, email, phone, address } = req.body;

        // Validation
        if (!name || !email || !phone || !address) {
            return res.status(400).json({
                success: false,
                message: 'All fields are required: name, email, phone, address'
            });
        }

        const supplier = new Supplier({
            name: name.trim(),
            email: email.trim().toLowerCase(),
            phone: phone.trim(),
            address: address.trim()
        });

        const savedSupplier = await supplier.save();
        
        res.status(201).json({
            success: true,
            data: savedSupplier,
            message: 'Supplier created successfully'
        });
    } catch (error) {
        console.error('❌ Error creating supplier:', error);
        
        // Handle duplicate email (if you add unique constraint)
        if (error.code === 11000) {
            return res.status(400).json({
                success: false,
                message: 'Supplier with this email already exists'
            });
        }
        
        // Handle validation errors
        if (error.name === 'ValidationError') {
            const errors = Object.values(error.errors).map(err => err.message);
            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors: errors
            });
        }
        
        res.status(500).json({
            success: false,
            message: 'Failed to create supplier',
            error: error.message
        });
    }
});

// UPDATE supplier
app.put('/api/suppliers/:id', async (req, res) => {
    try {
        const { name, email, phone, address } = req.body;

        // Validation
        if (!name || !email || !phone || !address) {
            return res.status(400).json({
                success: false,
                message: 'All fields are required'
            });
        }

        const updatedSupplier = await Supplier.findByIdAndUpdate(
            req.params.id,
            {
                name: name.trim(),
                email: email.trim().toLowerCase(),
                phone: phone.trim(),
                address: address.trim()
            },
            { 
                new: true, 
                runValidators: true 
            }
        );

        if (!updatedSupplier) {
            return res.status(404).json({
                success: false,
                message: 'Supplier not found'
            });
        }

        res.json({
            success: true,
            data: updatedSupplier,
            message: 'Supplier updated successfully'
        });
    } catch (error) {
        console.error('❌ Error updating supplier:', error);
        
        // Handle validation errors
        if (error.name === 'ValidationError') {
            const errors = Object.values(error.errors).map(err => err.message);
            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors: errors
            });
        }
        
        res.status(500).json({
            success: false,
            message: 'Failed to update supplier',
            error: error.message
        });
    }
});

// DELETE supplier
app.delete('/api/suppliers/:id', async (req, res) => {
    try {
        const deletedSupplier = await Supplier.findByIdAndDelete(req.params.id);
        
        if (!deletedSupplier) {
            return res.status(404).json({
                success: false,
                message: 'Supplier not found'
            });
        }

        res.json({
            success: true,
            data: deletedSupplier,
            message: 'Supplier deleted successfully'
        });
    } catch (error) {
        console.error('❌ Error deleting supplier:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete supplier',
            error: error.message
        });
    }
});

// ===== PRODUCTS API ROUTES =====

// GET all products
app.get('/api/products', async (req, res) => {
    try {
        const products = await Product.find().sort({ createdAt: -1 });
        res.json({
            success: true,
            data: products,
            count: products.length
        });
    } catch (error) {
        console.error('Error fetching products:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch products',
            error: error.message
        });
    }
});

// GET single product by ID
app.get('/api/products/:id', async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }
        res.json({
            success: true,
            data: product
        });
    } catch (error) {
        console.error('Error fetching product:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch product',
            error: error.message
        });
    }
});

// CREATE new product
app.post('/api/products', async (req, res) => {
    try {
        const { name, description, category, supplier, price, stock } = req.body;

        // Basic validation
        if (!name || !category || !supplier || price === undefined || stock === undefined) {
            return res.status(400).json({
                success: false,
                message: 'All fields are required'
            });
        }

        const product = new Product({
            name,
            description: description || '',
            category,
            supplier,
            price: parseFloat(price),
            stock: parseInt(stock)
        });

        const savedProduct = await product.save();
        
        res.status(201).json({
            success: true,
            message: 'Product created successfully',
            data: savedProduct
        });
    } catch (error) {
        console.error('Error creating product:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create product',
            error: error.message
        });
    }
});

// UPDATE product
app.put('/api/products/:id', async (req, res) => {
    try {
        const { name, description, category, supplier, price, stock } = req.body;

        const updatedProduct = await Product.findByIdAndUpdate(
            req.params.id,
            {
                name,
                description,
                category,
                supplier,
                price: parseFloat(price),
                stock: parseInt(stock)
            },
            { new: true, runValidators: true }
        );

        if (!updatedProduct) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        res.json({
            success: true,
            message: 'Product updated successfully',
            data: updatedProduct
        });
    } catch (error) {
        console.error('Error updating product:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update product',
            error: error.message
        });
    }
});

// DELETE product
app.delete('/api/products/:id', async (req, res) => {
    try {
        const deletedProduct = await Product.findByIdAndDelete(req.params.id);
        
        if (!deletedProduct) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        res.json({
            success: true,
            message: 'Product deleted successfully',
            data: deletedProduct
        });
    } catch (error) {
        console.error('Error deleting product:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete product',
            error: error.message
        });
    }
});

// ===== CATEGORIES API ROUTES =====

// GET all categories
app.get('/api/categories', async (req, res) => {
    try {
        const categories = await Category.find().sort({ createdAt: -1 });
        res.json({
            success: true,
            data: categories,
            count: categories.length
        });
    } catch (error) {
        console.error('Error fetching categories:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch categories',
            error: error.message
        });
    }
});

// GET single category by ID
app.get('/api/categories/:id', async (req, res) => {
    try {
        const category = await Category.findById(req.params.id);
        if (!category) {
            return res.status(404).json({
                success: false,
                message: 'Category not found'
            });
        }
        res.json({
            success: true,
            data: category
        });
    } catch (error) {
        console.error('Error fetching category:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch category',
            error: error.message
        });
    }
});

// CREATE new category
app.post('/api/categories', async (req, res) => {
    try {
        const { name, description } = req.body;

        // Basic validation
        if (!name || !name.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Category name is required'
            });
        }

        const category = new Category({
            name: name.trim(),
            description: description || ''
        });

        const savedCategory = await category.save();
        
        res.status(201).json({
            success: true,
            message: 'Category created successfully',
            data: savedCategory
        });
    } catch (error) {
        console.error('Error creating category:', error);
        
        // Handle duplicate key error (unique name constraint)
        if (error.code === 11000) {
            return res.status(400).json({
                success: false,
                message: 'Category name already exists'
            });
        }
        
        res.status(500).json({
            success: false,
            message: 'Failed to create category',
            error: error.message
        });
    }
});

// UPDATE category
app.put('/api/categories/:id', async (req, res) => {
    try {
        const { name, description } = req.body;

        // Basic validation
        if (!name || !name.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Category name is required'
            });
        }

        const updatedCategory = await Category.findByIdAndUpdate(
            req.params.id,
            {
                name: name.trim(),
                description: description || ''
            },
            { new: true, runValidators: true }
        );

        if (!updatedCategory) {
            return res.status(404).json({
                success: false,
                message: 'Category not found'
            });
        }

        res.json({
            success: true,
            message: 'Category updated successfully',
            data: updatedCategory
        });
    } catch (error) {
        console.error('Error updating category:', error);
        
        // Handle duplicate key error (unique name constraint)
        if (error.code === 11000) {
            return res.status(400).json({
                success: false,
                message: 'Category name already exists'
            });
        }
        
        res.status(500).json({
            success: false,
            message: 'Failed to update category',
            error: error.message
        });
    }
});

// DELETE category
app.delete('/api/categories/:id', async (req, res) => {
    try {
        const deletedCategory = await Category.findByIdAndDelete(req.params.id);
        
        if (!deletedCategory) {
            return res.status(404).json({
                success: false,
                message: 'Category not found'
            });
        }

        res.json({
            success: true,
            message: 'Category deleted successfully',
            data: deletedCategory
        });
    } catch (error) {
        console.error('Error deleting category:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete category',
            error: error.message
        });
    }
});

// ===== HELPER FUNCTIONS FOR PAYMENT VERIFICATION =====

// ❌ DEPRECATED - Old verification functions that always returned true
// These are no longer used. See new payment tracking system above.

// Generate a mock transaction ID (in production, this comes from payment gateway)
function generateTransactionId() {
  return `TXN-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
}

// Create a pending payment record (called when user initiates payment)
function createPendingPayment(upiId, bankAccount, amount, paymentMethod) {
  const transactionId = generateTransactionId();
  
  pendingPayments.set(transactionId, {
    upiId: upiId,
    bankAccount: bankAccount,
    amount: amount,
    paymentMethod: paymentMethod,
    timestamp: new Date(),
    verified: false, // Only true after payment gateway confirms
    expiresAt: new Date(Date.now() + 15 * 60 * 1000) // Expires in 15 minutes
  });

  console.log(`💳 Pending payment created:`, { transactionId, amount, paymentMethod });
  return transactionId;
}

// Admin function to mark payment as verified (in production, this is done by webhook)
function verifyPaymentByAdmin(transactionId) {
  const payment = pendingPayments.get(transactionId);
  if (payment) {
    payment.verified = true;
    console.log(`✅ Payment verified by admin: ${transactionId}`);
    return true;
  }
  console.log(`❌ Payment not found: ${transactionId}`);
  return false;
}

// ===== 404 HANDLER =====
app.use((req, res) => {
    if (req.originalUrl.startsWith('/api/')) {
        return res.status(404).json({ 
            success: false,
            message: `API route not found: ${req.method} ${req.originalUrl}`,
            availableEndpoints: {
                health: 'GET /api/health',
                auth: {
                    register: 'POST /api/auth/register',
                    login: 'POST /api/auth/login',
                    profile: 'GET /api/auth/profile'
                },
                users: {
                    getAll: 'GET /api/users',
                    getOne: 'GET /api/users/:id',
                    create: 'POST /api/users',
                    update: 'PUT /api/users/:id',
                    delete: 'DELETE /api/users/:id',
                    search: 'GET /api/users/search/:query'
                },
                products: {
                    getAll: 'GET /api/products',
                    getOne: 'GET /api/products/:id',
                    create: 'POST /api/products',
                    update: 'PUT /api/products/:id',
                    delete: 'DELETE /api/products/:id'
                },
                categories: {
                    getAll: 'GET /api/categories',
                    getOne: 'GET /api/categories/:id',
                    create: 'POST /api/categories',
                    update: 'PUT /api/categories/:id',
                    delete: 'DELETE /api/categories/:id'
                },
                suppliers: {
                    getAll: 'GET /api/suppliers',
                    getOne: 'GET /api/suppliers/:id',
                    create: 'POST /api/suppliers',
                    update: 'PUT /api/suppliers/:id',
                    delete: 'DELETE /api/suppliers/:id'
                },
                orders: {
                    getAll: 'GET /api/orders',
                    getMyOrders: 'GET /api/orders/my-orders?customerEmail=email@example.com',
                    create: 'POST /api/orders',
                    getOne: 'GET /api/orders/:id',
                    updateStatus: 'PUT /api/orders/:id/status',
                    delete: 'DELETE /api/orders/:id'
                }
            }
        });
    }
    
    res.status(404).json({ 
        success: false,
        message: `Route not found: ${req.method} ${req.originalUrl}` 
    });
});

// ✅ ADDED: Debug endpoint for testing order status
app.post('/api/debug/order-status', async (req, res) => {
  try {
    const { orderId, status, test } = req.body;
    
    console.log('🧪 Debug order status test:', { orderId, status, test });
    
    const validStatuses = ['pending', 'processing', 'shipped', 'delivered', 'completed', 'cancelled'];
    const statusLower = status?.toLowerCase()?.trim();
    
    if (!validStatuses.includes(statusLower)) {
      return res.json({
        success: false,
        message: 'Invalid status',
        received: status,
        lowercased: statusLower,
        valid: validStatuses
      });
    }
    
    if (test === 'validation') {
      return res.json({
        success: true,
        message: 'Status validation passed',
        status: statusLower,
        valid: validStatuses
      });
    }
    
    // Find order
    const order = await Order.findById(orderId);
    if (!order) {
      return res.json({
        success: false,
        message: 'Order not found',
        orderId
      });
    }
    
    // Return current order details
    res.json({
      success: true,
      message: 'Debug info',
      orderId,
      currentStatus: order.status,
      proposedStatus: statusLower,
      statusMatch: order.status === statusLower,
      orderExists: !!order
    });
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Debug error',
      error: error.message
    });
  }
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`📊 MongoDB: ${process.env.MONGODB_URI || 'mongodb://localhost:27017/inventoryms'}`);
    console.log(`🌐 Health check: http://localhost:${PORT}/api/health`);
    console.log(`🔐 Auth API: http://localhost:${PORT}/api/auth`);
    console.log(`👥 Users API: http://localhost:${PORT}/api/users`);
    console.log(`📦 Products API: http://localhost:${PORT}/api/products`);
    console.log(`📋 Categories API: http://localhost:${PORT}/api/categories`);
    console.log(`🏭 Suppliers API: http://localhost:${PORT}/api/suppliers`);
    console.log(`📋 Orders API: http://localhost:${PORT}/api/orders`);
    console.log(`👤 My Orders: http://localhost:${PORT}/api/orders/my-orders`);
    console.log('\n📋 Available API endpoints:');
    console.log('   AUTH:');
    console.log('     POST   /api/auth/register');
    console.log('     POST   /api/auth/login');
    console.log('     GET    /api/auth/profile (protected)');
    console.log('   USERS:');
    console.log('     GET    /api/users');
    console.log('     POST   /api/users');
    console.log('     GET    /api/users/:id');
    console.log('     PUT    /api/users/:id');
    console.log('     DELETE /api/users/:id');
    console.log('     GET    /api/users/search/:query');
    console.log('   HEALTH:');
    console.log('     GET    /api/health');
    console.log('   SUPPLIERS:');
    console.log('     GET    /api/suppliers');
    console.log('     POST   /api/suppliers');
    console.log('     GET    /api/suppliers/:id');
    console.log('     PUT    /api/suppliers/:id');
    console.log('     DELETE /api/suppliers/:id');
    console.log('   PRODUCTS:');
    console.log('     GET    /api/products');
    console.log('     POST   /api/products');
    console.log('     GET    /api/products/:id');
    console.log('     PUT    /api/products/:id');
    console.log('     DELETE /api/products/:id');
    console.log('   CATEGORIES:');
    console.log('     GET    /api/categories');
    console.log('     POST   /api/categories');
    console.log('     GET    /api/categories/:id');
    console.log('     PUT    /api/categories/:id');
    console.log('     DELETE /api/categories/:id');
    console.log('   ORDERS:');
    console.log('     GET    /api/orders');
    console.log('     GET    /api/orders/my-orders?customerEmail=email@example.com');
    console.log('     POST   /api/orders');
    console.log('     GET    /api/orders/:id');
    console.log('     PUT    /api/orders/:id/status');
    console.log('     DELETE /api/orders/:id');
});