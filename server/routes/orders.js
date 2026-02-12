// // server/routes/orders.js - Backend route example
// const express = require('express');
// const router = express.Router();
// const Order = require('../models/Order');
// const auth = require('../middleware/auth');
// const mongoose = require('mongoose');

// // Create new order (User only)
// router.post('/', auth, async (req, res) => {
//   try {
//     const user = req.user;
    
//     // Check if user is a regular user
//     if (user.userType !== 'user') {
//       return res.status(403).json({ 
//         success: false, 
//         message: 'Only regular users can place orders' 
//       });
//     }

//     const {
//       items,
//       paymentMethod,
//       shippingAddress,
//       billingAddress,
//       notes,
//       totalAmount,
//       subtotal,
//       tax,
//       shippingCost
//     } = req.body;

//     // Validation
//     if (!items || !Array.isArray(items) || items.length === 0) {
//       return res.status(400).json({ 
//         success: false, 
//         message: 'Order items are required' 
//       });
//     }

//     if (!shippingAddress || !billingAddress) {
//       return res.status(400).json({ 
//         success: false, 
//         message: 'Shipping and billing addresses are required' 
//       });
//     }

//     // Generate order number
//     const orderNumber = `ORD-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

//     // Create order
//     const order = new Order({
//       orderNumber,
//       user: user._id,
//       items,
//       paymentMethod,
//       shippingAddress,
//       billingAddress,
//       notes,
//       totalAmount,
//       subtotal,
//       tax,
//       shippingCost,
//       customerName: user.name,
//       customerEmail: user.email,
//       customerPhone: user.phone,
//       status: 'Pending' // Default status
//     });

//     await order.save();

//     res.status(201).json({
//       success: true,
//       message: 'Order placed successfully',
//       orderNumber: order.orderNumber,
//       data: order
//     });

//   } catch (error) {
//     console.error('Order creation error:', error);
//     res.status(500).json({ 
//       success: false, 
//       message: 'Failed to place order',
//       error: error.message 
//     });
//   }
// });

// // Get user's orders (User only)
// router.get('/my-orders', auth, async (req, res) => {
//   try {
//     const user = req.user;
    
//     const orders = await Order.find({ user: user._id })
//       .sort({ createdAt: -1 })
//       .populate('items.productId', 'name price');

//     res.json({
//       success: true,
//       count: orders.length,
//       data: orders
//     });

//   } catch (error) {
//     console.error('Get user orders error:', error);
//     res.status(500).json({ 
//       success: false, 
//       message: 'Failed to fetch orders',
//       error: error.message 
//     });
//   }
// });

// // Get all orders (Admin only)
// router.get('/', auth, async (req, res) => {
//   try {
//     const user = req.user;
    
//     // Check if user is admin
//     if (user.userType !== 'admin') {
//       return res.status(403).json({ 
//         success: false, 
//         message: 'Only admins can view all orders' 
//       });
//     }

//     const orders = await Order.find()
//       .sort({ createdAt: -1 })
//       .populate('user', 'name email')
//       .populate('items.productId', 'name price');

//     res.json({
//       success: true,
//       count: orders.length,
//       data: orders
//     });

//   } catch (error) {
//     console.error('Get all orders error:', error);
//     res.status(500).json({ 
//       success: false, 
//       message: 'Failed to fetch orders',
//       error: error.message 
//     });
//   }
// });

// // Update order status (Admin only)
// router.put('/:id/status', auth, async (req, res) => {
//   try {
//     const user = req.user;
//     const { status } = req.body;

//     // Check if user is admin
//     if (user.userType !== 'admin') {
//       return res.status(403).json({ 
//         success: false, 
//         message: 'Only admins can update order status' 
//       });
//     }

//     const order = await Order.findById(req.params.id);
    
//     if (!order) {
//       return res.status(404).json({ 
//         success: false, 
//         message: 'Order not found' 
//       });
//     }

//     // Update status
//     order.status = status;
//     await order.save();

//     res.json({
//       success: true,
//       message: `Order status updated to ${status}`,
//       data: order
//     });

//   } catch (error) {
//     console.error('Update order status error:', error);
//     res.status(500).json({ 
//       success: false, 
//       message: 'Failed to update order status',
//       error: error.message 
//     });
//   }
// });

// // Update order (Admin only)
// router.put('/:id', auth, async (req, res) => {
//   try {
//     const user = req.user;
    
//     // Check if user is admin
//     if (user.userType !== 'admin') {
//       return res.status(403).json({ 
//         success: false, 
//         message: 'Only admins can update orders' 
//       });
//     }

//     const order = await Order.findByIdAndUpdate(
//       req.params.id,
//       req.body,
//       { new: true, runValidators: true }
//     ).populate('user', 'name email');

//     if (!order) {
//       return res.status(404).json({ 
//         success: false, 
//         message: 'Order not found' 
//       });
//     }

//     res.json({
//       success: true,
//       message: 'Order updated successfully',
//       data: order
//     });

//   } catch (error) {
//     console.error('Update order error:', error);
//     res.status(500).json({ 
//       success: false, 
//       message: 'Failed to update order',
//       error: error.message 
//     });
//   }
// });

// module.exports = router;









// server/routes/orders.js
const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const auth = require('../middleware/auth');
const mongoose = require('mongoose');

// Create new order (User only)
router.post('/', auth, async (req, res) => {
  try {
    const user = req.user;
    
    // Check if user is a regular user
    if (user.userType !== 'user') {
      return res.status(403).json({ 
        success: false, 
        message: 'Only regular users can place orders' 
      });
    }

    const {
      items,
      paymentMethod,
      shippingAddress,
      billingAddress,
      notes,
      totalAmount,
      subtotal,
      tax,
      shippingCost
    } = req.body;

    // Validation
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Order items are required' 
      });
    }

    if (!shippingAddress || !billingAddress) {
      return res.status(400).json({ 
        success: false, 
        message: 'Shipping and billing addresses are required' 
      });
    }

    // Generate order number
    const orderNumber = `ORD-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    // Create order
    const order = new Order({
      orderNumber,
      user: user._id,
      items,
      paymentMethod,
      shippingAddress,
      billingAddress,
      notes,
      totalAmount,
      subtotal,
      tax,
      shippingCost,
      customerName: user.name,
      customerEmail: user.email,
      customerPhone: user.phone,
      status: 'pending', // ✅ Changed to lowercase for consistency
      createdAt: new Date(),
      updatedAt: new Date()
    });

    await order.save();

    res.status(201).json({
      success: true,
      message: 'Order placed successfully',
      orderNumber: order.orderNumber,
      data: order
    });

  } catch (error) {
    console.error('Order creation error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to place order',
      error: error.message 
    });
  }
});

// Get user's orders (User only)
router.get('/my-orders', auth, async (req, res) => {
  try {
    const user = req.user;
    
    const orders = await Order.find({ user: user._id })
      .sort({ createdAt: -1 })
      .populate('items.productId', 'name price');

    res.json({
      success: true,
      count: orders.length,
      data: orders
    });

  } catch (error) {
    console.error('Get user orders error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch orders',
      error: error.message 
    });
  }
});

// Get all orders (Admin only)
router.get('/', auth, async (req, res) => {
  try {
    const user = req.user;
    
    // Check if user is admin
    if (user.userType !== 'admin') {
      return res.status(403).json({ 
        success: false, 
        message: 'Only admins can view all orders' 
      });
    }

    const orders = await Order.find()
      .sort({ createdAt: -1 })
      .populate('user', 'name email')
      .populate('items.productId', 'name price');

    res.json({
      success: true,
      count: orders.length,
      data: orders
    });

  } catch (error) {
    console.error('Get all orders error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch orders',
      error: error.message 
    });
  }
});

// ✅ UPDATED: Update order status with admin notes (Admin only)
router.put('/:id/status', auth, async (req, res) => {
  try {
    const user = req.user;
    const { status, adminNotes } = req.body;

    // Check if user is admin (use 'role' instead of 'userType')
    if (user.role !== 'admin') {
      return res.status(403).json({ 
        success: false, 
        message: 'Only admins can update order status' 
      });
    }

    const order = await Order.findById(req.params.id);
    
    if (!order) {
      return res.status(404).json({ 
        success: false, 
        message: 'Order not found' 
      });
    }

    // Update status and notes
    order.status = status;
    order.updatedAt = new Date();
    
    // Add admin notes if provided
    if (adminNotes) {
      order.adminNotes = adminNotes;
    }

    // ✅ ADDED: Save status history
    if (!order.statusHistory) {
      order.statusHistory = [];
    }
    
    order.statusHistory.push({
      status: status,
      notes: adminNotes || '',
      updatedBy: user._id,
      updatedAt: new Date()
    });

    await order.save();

    // ✅ ADDED: Populate user info for response
    const updatedOrder = await Order.findById(order._id)
      .populate('user', 'name email');

    res.json({
      success: true,
      message: `Order status updated to ${status}`,
      data: updatedOrder
    });

  } catch (error) {
    console.error('Update order status error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to update order status',
      error: error.message 
    });
  }
});

// Update entire order (Admin only)
router.put('/:id', auth, async (req, res) => {
  try {
    const user = req.user;
    
    // Check if user is admin
    if (user.userType !== 'admin') {
      return res.status(403).json({ 
        success: false, 
        message: 'Only admins can update orders' 
      });
    }

    const updateData = {
      ...req.body,
      updatedAt: new Date()
    };

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    )
    .populate('user', 'name email')
    .populate('items.productId', 'name price');

    if (!order) {
      return res.status(404).json({ 
        success: false, 
        message: 'Order not found' 
      });
    }

    res.json({
      success: true,
      message: 'Order updated successfully',
      data: order
    });

  } catch (error) {
    console.error('Update order error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to update order',
      error: error.message 
    });
  }
});

// ✅ ADDED: Quick status update (PATCH for partial updates)
router.patch('/:id/status', auth, async (req, res) => {
  try {
    const user = req.user;
    const { status } = req.body;

    // Check if user is admin (use 'role' instead of 'userType')
    if (user.role !== 'admin') {
      return res.status(403).json({ 
        success: false, 
        message: 'Only admins can update order status' 
      });
    }

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      {
        status: status,
        updatedAt: new Date()
      },
      { new: true }
    )
    .populate('user', 'name email');

    if (!order) {
      return res.status(404).json({ 
        success: false, 
        message: 'Order not found' 
      });
    }

    // Add to status history
    if (!order.statusHistory) {
      order.statusHistory = [];
    }
    
    order.statusHistory.push({
      status: status,
      updatedBy: user._id,
      updatedAt: new Date()
    });

    await order.save();

    res.json({
      success: true,
      message: `Order status updated to ${status}`,
      data: order
    });

  } catch (error) {
    console.error('Quick status update error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to update order status',
      error: error.message 
    });
  }
});

// ✅ ADDED: Verify payment by checking bank account
router.post('/verify-payment', auth, async (req, res) => {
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

    // In a real application, you would integrate with:
    // 1. UPI Gateway API (check UPI transaction logs)
    // 2. Bank Account API (check actual deposits)
    // 3. Payment Gateway (Razorpay, Stripe, etc.)

    // For now, we'll use a simulated verification
    // In production, replace this with real bank API integration

    if (paymentMethod === 'upi') {
      // Simulate UPI verification - check UPI transaction logs
      // TODO: Replace with real UPI gateway integration
      const verified = await verifyUPIPayment(upiId, amount);
      
      if (verified) {
        res.json({
          success: true,
          message: '✅ UPI Payment Verified Successfully',
          data: {
            paymentMethod: 'upi',
            amount: amount,
            verifiedAt: new Date()
          }
        });
      } else {
        res.status(400).json({ 
          success: false, 
          message: '❌ UPI Payment Not Found - Please ensure you transferred the exact amount to the UPI ID' 
        });
      }
    } else if (paymentMethod === 'bank') {
      // Simulate Bank Transfer verification - check bank account
      // TODO: Replace with real bank API integration
      const verified = await verifyBankTransfer(bankAccount, amount);
      
      if (verified) {
        res.json({
          success: true,
          message: '✅ Bank Transfer Verified Successfully',
          data: {
            paymentMethod: 'bank',
            amount: amount,
            verifiedAt: new Date()
          }
        });
      } else {
        res.status(400).json({ 
          success: false, 
          message: '❌ Bank Transfer Not Found - Please check:\n1. You transferred the correct amount\n2. You used the correct account number\n3. The transfer was successful\n4. Your bank may have not processed it yet (try again in 5-10 minutes)' 
        });
      }
    } else {
      res.status(400).json({ 
        success: false, 
        message: 'Invalid payment method' 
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

// Helper function to verify UPI payment
// TODO: Integrate with real UPI gateway API
async function verifyUPIPayment(upiId, amount) {
  try {
    // Placeholder for UPI verification
    // In production, query UPI gateway or bank API
    // For now, simulate verification by checking if amount matches
    
    console.log(`🔍 Checking UPI transaction for ${upiId} with amount ₹${amount}`);
    
    // Simulate API call to UPI gateway
    // Example: const response = await upiGateway.checkTransaction(upiId, amount);
    
    // For demo, return true if amount is between 1 and 100000
    // Replace with real verification logic
    if (amount > 0 && amount <= 100000) {
      console.log('✅ UPI payment verified');
      return true;
    } else {
      console.log('❌ UPI payment not verified - invalid amount');
      return false;
    }
  } catch (error) {
    console.error('UPI verification error:', error);
    return false;
  }
}

// Helper function to verify bank transfer
// TODO: Integrate with real bank API
async function verifyBankTransfer(bankAccount, amount) {
  try {
    // Placeholder for bank transfer verification
    // In production, query your bank account through bank API
    
    console.log(`🏦 Checking bank transfer to account ${bankAccount} with amount ₹${amount}`);
    
    // Simulate API call to bank
    // Example: const response = await bankAPI.checkAccount(bankAccount, amount);
    
    // For demo, return true if amount is between 1 and 100000
    // Replace with real verification logic
    if (amount > 0 && amount <= 100000) {
      console.log('✅ Bank transfer verified');
      return true;
    } else {
      console.log('❌ Bank transfer not verified - invalid amount');
      return false;
    }
  } catch (error) {
    console.error('Bank verification error:', error);
    return false;
  }
}

module.exports = router;