// SETUP CHECKLIST FOR PROPER ORDER HANDLING
// =========================================

/**
 * STEP 1: Setup Admin User
 * 
 * Run this command in the server directory:
 * node seedAdmin.js
 * 
 * This creates:
 * - Email: admin@example.com
 * - Password: admin123
 * - Role: admin
 */

/**
 * STEP 2: Verify Admin User in Database
 * 
 * Check MongoDB to confirm:
 * - Admin user exists
 * - Has role field set to "admin"
 * - Has password hashed (not plain text)
 * 
 * Command (if using MongoDB Compass or Atlas):
 * db.users.findOne({ email: "admin@example.com" })
 * 
 * Should show:
 * {
 *   _id: ObjectId(...),
 *   name: "Admin User",
 *   email: "admin@example.com",
 *   role: "admin",  // <-- IMPORTANT: Must be "admin"
 *   password: "$2a$10$...", // Hashed
 *   ...
 * }
 */

/**
 * STEP 3: Test Admin Login
 * 
 * 1. Go to http://localhost:3000/admin/login
 * 2. Enter:
 *    - Email: admin@example.com
 *    - Password: admin123
 * 3. Should redirect to /admin/dashboard
 * 4. Check browser console for "✅ Auth Middleware: User authenticated"
 */

/**
 * STEP 4: Create Test Order (As User)
 * 
 * 1. Register as a user
 *    - Email: testuser@gmail.com
 *    - Password: password123
 * 2. Browse products and add to cart
 * 3. Proceed to checkout
 * 4. Place order
 * 5. Should see order in user dashboard with "pending" status
 */

/**
 * STEP 5: Update Order Status (As Admin)
 * 
 * 1. Login as admin (admin@example.com / admin123)
 * 2. Go to Admin > Orders
 * 3. Find the test order
 * 4. Click status dropdown
 * 5. Change status to "processing"
 * 6. Should see success message: "✅ Order status updated to processing"
 * 
 * If you see error:
 * - Check browser console for actual role value
 * - Check server console for "Only admins can update order status"
 * - May need to run: node seedAdmin.js again
 */

/**
 * STEP 6: Verify User Sees Update
 * 
 * 1. Login as the test user (testuser@gmail.com)
 * 2. Go to User > Orders
 * 3. Find the order
 * 4. Status should show "processing" (updated by admin)
 * 5. Or refresh page to see update
 * 
 * If not updating in real-time:
 * - Check browser console for WebSocket connections
 * - Refresh page manually (auto-refresh happens every 30 seconds)
 */

/**
 * TROUBLESHOOTING CHECKLIST
 */

// Problem: "Only admins can update order status"
// ✓ Verify admin user exists: db.users.findOne({ email: "admin@example.com" })
// ✓ Check role field: should be "admin" (lowercase)
// ✓ Check auth middleware: admin token should decode to user with role: "admin"
// ✓ Check localStorage: token should be valid JWT
// ✓ Delete browser cookies/cache and try again

// Problem: Status not updating for user
// ✓ Refresh user's Orders page manually
// ✓ Check server logs for WebSocket events
// ✓ Verify WebSocket connection in browser DevTools
// ✓ Check that user is logged in (token in localStorage)

// Problem: Admin can't login
// ✓ Check credentials: admin@example.com / admin123
// ✓ Verify admin user in database
// ✓ Check server logs for auth errors
// ✓ Try clearing browser cache and cookies

// Problem: Order not created
// ✓ User must be logged in (have valid token)
// ✓ Cart must have items
// ✓ Checkout form must be filled completely
// ✓ Check server logs for order creation errors

/**
 * KEY FILES TO KNOW
 */

/*
 * Backend (Node.js/Express):
 * - server/server.js - Main server, contains PUT /api/orders/:id/status
 * - server/middleware/auth.js - Authentication middleware, validates tokens
 * - server/models/User.js - User schema with role field
 * - server/models/Order.js - Order schema with status, statusHistory
 * - server/routes/auth.js - Auth endpoints (login, register)
 * 
 * Frontend (React):
 * - client/src/context/AuthContext.js - Global auth state
 * - client/src/components/Admin/Orders.js - Admin orders management
 * - client/src/components/User/Orders.js - User orders view
 * - client/src/services/api.js - API calls (ordersAPI.updateStatus)
 * 
 * Configuration:
 * - .env file should have MONGODB_URI and JWT_SECRET
 * - Backend runs on http://localhost:5000
 * - Frontend runs on http://localhost:3000
 */

/**
 * DATABASE MIGRATION (If needed)
 */

// Add role field to all existing users:
// db.users.updateMany({}, { $set: { role: { $cond: [{ $eq: ["$role", "admin"] }, "admin", "user"] } } })

// Or set specific user as admin:
// db.users.updateOne({ email: "admin@example.com" }, { $set: { role: "admin" } })

/**
 * API RESPONSE FORMAT
 */

// Success response:
// {
//   success: true,
//   data: { /* updated order object */ },
//   message: "Order status updated to processing",
//   previousStatus: "pending",
//   newStatus: "processing"
// }

// Error response:
// {
//   success: false,
//   message: "Only admins can update order status",
//   error: "Error details here"
// }
