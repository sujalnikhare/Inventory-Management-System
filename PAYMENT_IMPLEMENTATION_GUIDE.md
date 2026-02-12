
# UPI & Bank Transfer Payment Implementation Guide

## Overview
This guide explains how to integrate UPI and Bank Transfer payment options in your Inventory Management System with zero costs.

---

## STEP 1: Update Payment Configuration

### Edit `client/src/config/paymentConfig.js`

Replace the placeholders with your actual payment details:

```javascript
export const PAYMENT_CONFIG = {
  upi: {
    id: 'your-business-upi@bank', // e.g., business@upi or shop@okhdfcbank
    name: 'UPI ID'
  },
  
  bank: {
    accountName: 'Your Business Name',
    accountNumber: '9876543210123456', // Your 16-digit account number
    ifscCode: 'HDFC0000001', // Get from your bank
    bankName: 'HDFC Bank',
    accountType: 'Savings'
  }
};
```

### How to Get Your Details:

**For UPI ID:**
- Open Google Pay, PhonePe, or any UPI app
- Your UPI ID is displayed in settings
- Format: `username@bankname` (e.g., `shop@okhdfcbank`)

**For Bank Details:**
- Check your bank passbook or net banking
- Get IFSC code from bank website or passbook
- Account number is on your cheque or bank statement

---

## STEP 2: Update Order Model (Backend)

Add payment status field to `server/models/Order.js`:

```javascript
const orderSchema = new Schema({
  // ... existing fields ...
  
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
  
  paymentReference: String, // Transaction ID or reference number
  
  paymentVerifiedAt: Date,
  
  verifiedBy: String // Admin ID or system
});
```

---

## STEP 3: Create Payment Verification API

Add endpoints to `server/routes/orders.js`:

```javascript
// Mark payment as verified (Admin Only)
router.put('/:orderId/verify-payment', auth, async (req, res) => {
  try {
    const { reference, verifiedBy } = req.body;
    
    const order = await Order.findByIdAndUpdate(
      req.params.orderId,
      {
        paymentStatus: 'verified',
        paymentReference: reference,
        paymentVerifiedAt: new Date(),
        verifiedBy: verifiedBy
      },
      { new: true }
    );
    
    res.json({ 
      success: true, 
      message: 'Payment verified successfully',
      order 
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get pending payment orders (Admin Dashboard)
router.get('/pending-payments', auth, async (req, res) => {
  try {
    const orders = await Order.find({
      paymentStatus: 'pending_verification',
      paymentMethod: { $in: ['upi', 'bank'] }
    })
    .populate('userId', 'name email')
    .sort({ createdAt: -1 });
    
    res.json({ success: true, orders });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
```

---

## STEP 4: Update Admin Dashboard

Add payment verification section to `client/src/components/Admin/Orders.js`:

```javascript
// Show pending payment orders
const pendingPaymentOrders = orders.filter(
  order => order.paymentStatus === 'pending_verification'
);

// Add this UI section
<div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
  <h3 className="font-bold text-yellow-900">
    Pending Payment Verification: {pendingPaymentOrders.length}
  </h3>
  {pendingPaymentOrders.map(order => (
    <div key={order._id} className="mt-2 p-2 bg-white rounded">
      <p>Order #{order.orderNumber}</p>
      <p>Amount: ₹{order.totalAmount}</p>
      <p>Method: {order.paymentMethod}</p>
      <button 
        onClick={() => verifyPayment(order._id)}
        className="mt-2 px-4 py-2 bg-green-600 text-white rounded"
      >
        Mark as Verified
      </button>
    </div>
  ))}
</div>
```

---

## STEP 5: Setup Instructions for Users

### For UPI Payments:

1. Select "UPI Payment" during checkout
2. Copy your UPI ID or scan the QR code (you can add QR generation later)
3. Send payment using any UPI app
4. Check the "I have completed the UPI payment" checkbox
5. Click "Place Order"

### For Bank Transfer:

1. Select "Bank Transfer" during checkout
2. Copy the bank account details or note them down
3. Use NEFT/RTGS/IMPS to transfer from your bank
4. Mention your Order Number in the reference
5. Check the "I have transferred" checkbox
6. Click "Place Order"

---

## STEP 6: Payment Verification Workflow

### Admin Verification Process:

1. **Receive Notification**: Admin gets email/dashboard notification
2. **Check Payment**: Verify payment in your bank account
3. **Verify in System**: 
   - Go to Admin Dashboard → Orders
   - Find pending payment orders
   - Click "Verify Payment"
   - Enter transaction reference
   - Save
4. **Update Order Status**: Mark order as "Confirmed" after payment verification

### Customer Notification:

Add email notification in backend:

```javascript
// After payment verification
await sendEmail(order.customerEmail, {
  subject: 'Payment Verified - Order Confirmed',
  html: `Your payment for Order #${order.orderNumber} has been verified. Your order is now confirmed.`
});
```

---

## STEP 7: Security Best Practices

1. **Never share secrets**: Don't commit actual UPI/Bank details to public repos
2. **Use environment variables** (optional for sensitive data):
   ```javascript
   REACT_APP_UPI_ID=your-upi-id@bank
   ```

3. **Manual verification** is secure: Always verify payment in your actual bank account
4. **Keep records**: Maintain transaction screenshots/references

---

## STEP 8: Testing

### Test the Flow:

1. **Local Testing**:
   - Run frontend: `npm start` in client folder
   - Run backend: `npm start` in server folder
   - Navigate to checkout
   - Select UPI or Bank Transfer
   - Verify payment details display correctly

2. **Production Testing**:
   - Deploy to your hosting
   - Perform test order with payment method
   - Verify in admin dashboard
   - Confirm email notifications work

### Test Data:

```javascript
// Use for testing
UPI: test@upi (replace with actual)
Bank: Add test account details
Amount: ₹100-500 for testing
```

---

## STEP 9: Customize Payment Messages

Edit `PAYMENT_CONFIG.instructions` in `paymentConfig.js`:

```javascript
instructions: {
  upi: 'Your custom UPI payment instructions...',
  bank: 'Your custom bank transfer instructions...'
}
```

---

## STEP 10: Future Enhancements

1. **Add QR Code Generator** for UPI ID
2. **Email Verification** when payment details provided
3. **Automated Payment Verification** using bank APIs
4. **Payment Gateway Integration** (Razorpay, PayU) if needed later
5. **Invoice Generation** after payment verification

---

## Troubleshooting

### Problem: Payment details not showing
- Clear browser cache
- Check if payment method is selected
- Verify PAYMENT_CONFIG has values

### Problem: Verification not working
- Check Order model has `paymentStatus` field
- Verify API endpoint is created
- Check admin permissions

### Problem: Customers can't find UPI ID
- Make sure UPI ID format is correct
- Test with actual UPI app
- Consider adding QR code later

---

## Support & Maintenance

- Monitor pending payment orders daily
- Send reminders to customers for pending payments
- Keep payment details updated if bank account changes
- Regularly backup order payment records

---

## Summary

✅ **Zero-Cost Payment Options**
✅ **Manual Verification Process**
✅ **Simple Backend Integration**
✅ **User-Friendly UI**
✅ **Admin Dashboard Support**

You now have a fully functional payment system without any transaction fees!
