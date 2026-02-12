const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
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
});

const orderSchema = new mongoose.Schema({
  orderNumber: {
    type: String,
    required: true,
    unique: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false
  },
  items: [orderItemSchema],
  paymentMethod: {
    type: String,
    enum: ['cash', 'card', 'online', 'upi', 'bank'],
    default: 'cash'
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'pending_verification', 'verified', 'failed'],
    default: 'pending'
  },
  paymentVerifiedAt: {
    type: Date,
    default: null
  },
  paymentReference: {
    type: String,
    default: ''
  },
    type: String,
    required: true
  },
  billingAddress: {
    type: String,
    required: true
  },
  notes: {
    type: String,
    default: ''
  },
  totalAmount: {
    type: Number,
    required: true,
    min: 0
  },
  subtotal: {
    type: Number,
    required: true,
    min: 0
  },
  tax: {
    type: Number,
    default: 0
  },
  shippingCost: {
    type: Number,
    default: 0
  },
  customerName: {
    type: String,
    required: true
  },
  customerEmail: {
    type: String,
    required: true
  },
  customerPhone: {
    type: String,
    default: ''
  },
  status: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'cancelled', 'shipped', 'delivered'],
    default: 'pending'
  },
  adminNotes: {
    type: String,
    default: ''
  },
  statusHistory: [{
    status: String,
    notes: String,
    updatedBy: mongoose.Schema.Types.ObjectId,
    updatedAt: Date
  }],
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Calculate total for each order item
orderItemSchema.virtual('itemTotal').get(function() {
  return this.quantity * this.price;
});

// Pre-save hook to normalize status
orderSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  
  // Ensure status is always lowercase
  if (this.status && typeof this.status === 'string') {
    this.status = this.status.toLowerCase().trim();
  }
  next();
});

// ✅ ADDED: Instance method for consistent status updates
orderSchema.methods.updateStatus = function(newStatus, adminNotes = '', updatedBy = null) {
  // Normalize status
  const normalizedStatus = typeof newStatus === 'string' ? newStatus.toLowerCase().trim() : newStatus;
  
  // Validate status
  const validStatuses = ['pending', 'processing', 'shipped', 'delivered', 'completed', 'cancelled'];
  if (!validStatuses.includes(normalizedStatus)) {
    throw new Error(`Invalid status: ${newStatus}. Must be one of: ${validStatuses.join(', ')}`);
  }
  
  const previousStatus = this.status;
  
  // Update status
  this.status = normalizedStatus;
  
  // Add admin notes if provided
  if (adminNotes) {
    this.adminNotes = adminNotes;
  }
  
  // Add to status history
  if (!this.statusHistory) {
    this.statusHistory = [];
  }
  
  this.statusHistory.push({
    status: normalizedStatus,
    notes: adminNotes || `Status changed from ${previousStatus} to ${normalizedStatus}`,
    updatedBy: updatedBy || null,
    updatedAt: new Date()
  });
  
  return this.save();
};

module.exports = mongoose.model('Order', orderSchema);