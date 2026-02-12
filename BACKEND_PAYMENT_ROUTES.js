// Sample Backend Code for Payment Verification
// Add these routes to server/routes/orders.js

// ==========================================
// ROUTE 1: Verify Payment (Admin Only)
// ==========================================
router.put('/:orderId/verify-payment', auth, async (req, res) => {
  try {
    const { reference, verifiedBy } = req.body;
    
    // Verify admin role
    const user = await User.findById(req.user.id);
    if (user.role !== 'admin') {
      return res.status(403).json({ 
        error: 'Only admins can verify payments' 
      });
    }

    // Find and update order
    const order = await Order.findByIdAndUpdate(
      req.params.orderId,
      {
        paymentStatus: 'verified',
        paymentReference: reference || '',
        paymentVerifiedAt: new Date(),
        verifiedBy: verifiedBy || req.user.id
      },
      { new: true }
    ).populate('userId', 'name email');

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    // Optional: Send verification email to customer
    // await sendEmail(order.userId.email, {
    //   subject: 'Payment Verified - Order Confirmed',
    //   html: `Your payment for Order #${order.orderNumber} has been verified!`
    // });

    res.json({
      success: true,
      message: 'Payment verified successfully',
      order
    });

  } catch (error) {
    console.error('Payment verification error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// ROUTE 2: Get Pending Payment Orders
// ==========================================
router.get('/pending-payments', auth, async (req, res) => {
  try {
    // Verify admin role
    const user = await User.findById(req.user.id);
    if (user.role !== 'admin') {
      return res.status(403).json({ 
        error: 'Only admins can view pending payments' 
      });
    }

    // Get orders with pending payment verification
    const orders = await Order.find({
      paymentStatus: 'pending_verification',
      paymentMethod: { $in: ['upi', 'bank'] }
    })
      .populate('userId', 'name email phone')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: orders.length,
      orders
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// ROUTE 3: Get Payment Statistics
// ==========================================
router.get('/payment-stats', auth, async (req, res) => {
  try {
    // Verify admin role
    const user = await User.findById(req.user.id);
    if (user.role !== 'admin') {
      return res.status(403).json({ 
        error: 'Only admins can view stats' 
      });
    }

    const stats = await Order.aggregate([
      {
        $group: {
          _id: '$paymentStatus',
          count: { $sum: 1 },
          totalAmount: { $sum: '$totalAmount' }
        }
      }
    ]);

    const methodStats = await Order.aggregate([
      {
        $group: {
          _id: '$paymentMethod',
          count: { $sum: 1 },
          totalAmount: { $sum: '$totalAmount' }
        }
      }
    ]);

    res.json({
      success: true,
      paymentStatus: stats,
      paymentMethods: methodStats
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// ROUTE 4: Update Order Model (Add to Order.js)
// ==========================================
/*
const orderSchema = new Schema({
  // ... existing fields ...
  
  // Add these fields for payment tracking:
  paymentMethod: {
    type: String,
    enum: ['cash', 'upi', 'bank'],
    default: 'cash'
  },
  
  paymentStatus: {
    type: String,
    enum: ['pending', 'pending_verification', 'verified', 'completed', 'failed'],
    default: 'pending'
  },
  
  paymentReference: {
    type: String,
    description: 'Transaction ID or reference number from UPI/Bank'
  },
  
  paymentVerifiedAt: {
    type: Date,
    description: 'When payment was verified by admin'
  },
  
  verifiedBy: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    description: 'Admin who verified the payment'
  }
});
*/

// ==========================================
// ROUTE 5: Send Payment Reminder (Optional)
// ==========================================
router.post('/:orderId/send-payment-reminder', auth, async (req, res) => {
  try {
    const order = await Order.findById(req.params.orderId)
      .populate('userId', 'name email');

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (order.paymentStatus !== 'pending_verification') {
      return res.status(400).json({ 
        error: 'This order does not require payment reminder' 
      });
    }

    // Send reminder email
    // await sendEmail(order.userId.email, {
    //   subject: 'Payment Reminder - Order #' + order.orderNumber,
    //   html: `
    //     Please complete your payment for Order #${order.orderNumber}
    //     Amount: ₹${order.totalAmount}
    //     Payment Method: ${order.paymentMethod}
    //   `
    // });

    res.json({
      success: true,
      message: 'Reminder email sent to customer'
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// ROUTE 6: Cancel Order if Payment Not Received
// ==========================================
router.post('/:orderId/cancel-unpaid', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (user.role !== 'admin') {
      return res.status(403).json({ 
        error: 'Only admins can cancel orders' 
      });
    }

    const order = await Order.findByIdAndUpdate(
      req.params.orderId,
      {
        status: 'cancelled',
        paymentStatus: 'failed'
      },
      { new: true }
    );

    res.json({
      success: true,
      message: 'Order cancelled - Payment not received',
      order
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// USAGE IN ADMIN DASHBOARD:
// ==========================================

/*
// Get pending payments
fetch('/api/orders/pending-payments', {
  headers: { 'Authorization': `Bearer ${token}` }
})
.then(r => r.json())
.then(data => console.log('Pending:', data.orders))

// Verify a payment
fetch('/api/orders/ORDER_ID/verify-payment', {
  method: 'PUT',
  headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({ reference: 'TXN123456' })
})
.then(r => r.json())
.then(data => console.log('Verified:', data))

// Get statistics
fetch('/api/orders/payment-stats', {
  headers: { 'Authorization': `Bearer ${token}` }
})
.then(r => r.json())
.then(data => console.log('Stats:', data))
*/

module.exports = router;
