// ORDER HANDLING INTEGRATION GUIDE
// ================================

/**
 * FLOW: Admin Updates Order Status
 * 
 * 1. Admin clicks status button on Admin Orders page
 *    - File: client/src/components/Admin/Orders.js
 *    - Function: handleUpdateStatus(orderId, newStatus, notes)
 * 
 * 2. Frontend API call to backend
 *    - Endpoint: PUT /api/orders/:id/status
 *    - Auth required: YES (admin only)
 *    - Payload: { status: "lowercase-status", adminNotes: "optional notes" }
 *    - File: server/server.js (line ~490)
 * 
 * 3. Backend validates admin role
 *    - Checks: user.role === 'admin'
 *    - If not admin: returns 403 with error message
 *    - If admin: proceeds with update
 * 
 * 4. Backend updates order in database
 *    - Updates: order.status, order.updatedAt
 *    - Adds to: order.statusHistory with admin info
 *    - Saves to database
 * 
 * 5. Backend emits WebSocket event (real-time notification)
 *    - Event: orderStatusUpdated
 *    - Notifies: All admins (global.io.emit)
 *    - Notifies: Customer if connected (private message)
 * 
 * 6. Frontend receives response
 *    - Updates local state in admin Orders page
 *    - Updates selected order if visible
 *    - Refreshes order list
 *    - Shows success alert
 * 
 * 7. User sees update (if online)
 *    - WebSocket event received on user's Orders page
 *    - Order list automatically refreshes
 *    - Shows update notification
 * 
 * 8. User sees update (if offline)
 *    - When user logs in later, order list fetches from database
 *    - Shows updated status
 */

/**
 * DATABASE SCHEMA
 */
const orderSchema = {
  _id: "ObjectId",
  orderNumber: "ORD-1769518593280",
  user: "UserId", // Reference to user who placed order
  items: [
    {
      productId: "ProductId",
      productName: "Product Name",
      quantity: 2,
      price: 1280
    }
  ],
  status: "pending", // pending, processing, shipped, delivered, completed, cancelled
  adminNotes: "Processing this order",
  statusHistory: [
    {
      status: "pending",
      notes: "Order placed",
      updatedBy: "AdminId",
      updatedAt: "2026-01-27T12:00:00Z"
    },
    {
      status: "processing",
      notes: "Order is being processed",
      updatedBy: "AdminId",
      updatedAt: "2026-01-27T12:30:00Z"
    }
  ],
  customerName: "Sujal Nikhare",
  customerEmail: "sujalnikhare@gmail.com",
  customerPhone: "9999999999",
  shippingAddress: "Address here",
  totalAmount: 5760,
  createdAt: "2026-01-27T12:00:00Z",
  updatedAt: "2026-01-27T12:30:00Z"
};

/**
 * ADMIN ORDERS PAGE - STATUS UPDATE
 * File: client/src/components/Admin/Orders.js
 * 
 * Key functions:
 * - handleUpdateStatus(orderId, newStatus, notes)
 * - fetchOrders(forceRefresh)
 * - calculateStats(orderList)
 * 
 * Features:
 * - Shows all orders from all customers
 * - Admin can update status with optional notes
 * - Displays order total in rupees (₹)
 * - Shows admin notes and status history
 * - Real-time WebSocket notifications when user updates order
 */

/**
 * USER ORDERS PAGE - VIEW ORDERS
 * File: client/src/components/User/Orders.js
 * 
 * Key functions:
 * - fetchMyOrders()
 * - Listens to WebSocket events
 * - Displays order status updates
 * 
 * Features:
 * - Shows only current user's orders
 * - Displays order status (pending, processing, etc.)
 * - Shows order items and total amount in rupees (₹)
 * - Real-time updates when admin changes status
 * - Auto-refreshes every 30 seconds for offline updates
 */

/**
 * TROUBLESHOOTING
 */

// Issue: "Only admins can update order status"
// Solution: Ensure admin user has role: "admin" in database
// Fix: Run: node server/seedAdmin.js

// Issue: Status not updating on user's page
// Solution: WebSocket might not be connected
// Check: console.log in Orders.js to see if listening to events
// Fix: Ensure user is online and page is refreshing every 30s

// Issue: Admin login fails
// Solution: Check if user has role === 'admin'
// Fix: Direct MongoDB query to set role
// db.users.updateOne({ email: "admin@example.com" }, { $set: { role: "admin" } })

/**
 * VERIFYING THE SYSTEM
 */

// Step 1: Create admin user
// node server/seedAdmin.js

// Step 2: Login as admin
// Email: admin@example.com
// Password: admin123

// Step 3: Create a test order as user
// Navigate to user dashboard, add product to cart, checkout

// Step 4: Update order status as admin
// Go to Admin > Orders, click on order, change status

// Step 5: Verify user sees update
// User should see status change in real-time (if online)
// Or when they refresh the page

/**
 * API ENDPOINTS
 */

// GET /api/orders - Admin: Get all orders, User: Get own orders
// GET /api/orders/:id - Get specific order
// GET /api/orders/my-orders - Get current user's orders (requires auth)
// PUT /api/orders/:id/status - Update order status (admin only, requires auth)
// PATCH /api/orders/:id/status - Quick status update (admin only)
// POST /api/orders/:id/cancel - Cancel order

/**
 * AUTHENTICATION FLOW
 */

// Token stored in localStorage.getItem('token')
// Sent in header: Authorization: Bearer {token}
// Backend middleware: auth.js validates token and extracts user
// User object has: _id, name, email, role ('admin' or 'user')
// Role determines what endpoints user can access
