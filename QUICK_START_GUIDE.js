// QUICK START GUIDE - ORDER HANDLING
// =================================

/**
 * COMPLETE WORKFLOW FOR ORDER STATUS UPDATES
 */

// ====================
// 1. INITIAL SETUP (Run once)
// ====================

/*
In terminal, navigate to server directory:
cd server

Create admin user:
node seedAdmin.js

Output should show:
✅ Admin user created successfully!
📧 Email:    admin@example.com
🔐 Password: admin123
*/

// ====================
// 2. START APPLICATION
// ====================

/*
Terminal 1 (Backend):
cd server
npm run dev

You should see:
🚀 Server running on port 5000
✅ MongoDB connected successfully

Terminal 2 (Frontend):
cd client
npm start

Browser should open to http://localhost:3000
*/

// ====================
// 3. TEST THE FLOW
// ====================

/**
 * STEP A: Create a User Account (if you don't have one)
 */

// 1. Click "User Register" on login page
// 2. Fill the form:
//    - Name: Test User
//    - Email: testuser@gmail.com
//    - Password: password123
//    - Address: Test Address
// 3. Click Register
// 4. Auto-login to /user/dashboard

/**
 * STEP B: Place a Test Order
 */

// 1. Go to User > Products
// 2. Add some products to cart
// 3. Click Checkout
// 4. Fill delivery address
// 5. Choose payment method
// 6. Click "Place Order"
// 7. You should see order in User > Orders with status "pending"

/**
 * STEP C: Login as Admin
 */

// 1. Open new browser tab
// 2. Go to http://localhost:3000/admin/login
// 3. Enter:
//    - Email: admin@example.com
//    - Password: admin123
// 4. Click Login
// 5. Should redirect to /admin/dashboard

/**
 * STEP D: Update Order Status
 */

// 1. Go to Admin > Orders
// 2. Find the test order (look for customer name "Test User")
// 3. Click the order to expand details
// 4. Look for the status dropdown or buttons
// 5. Change status from "pending" to "processing"
// 6. Should see success message:
//    "✅ Order status updated to processing"

// 7. Check server console - should show:
//    🔐 Auth user details: { role: "admin" }
//    ✅ Order ... status updated from pending to processing

/**
 * STEP E: Verify User Sees Update
 */

// 1. Go back to User Orders tab
// 2. Refresh the page (or wait 30 seconds for auto-refresh)
// 3. Order status should now show "processing"
// 4. You might see update notification if WebSocket is connected

// ====================
// 4. EXPECTED STATUS FLOW
// ====================

/*
pending → processing → shipped → delivered → completed
              ↓
            cancelled (can cancel from pending or processing)
*/

// ====================
// 5. COMMON ISSUES & FIXES
// ====================

/**
 * Issue: "Only admins can update order status"
 * 
 * Cause: Admin user doesn't have role: "admin" in database
 * 
 * Fix:
 * 1. Check user exists: db.users.findOne({ email: "admin@example.com" })
 * 2. If role is not "admin", run seedAdmin.js again
 * 3. Or manually update: 
 *    db.users.updateOne({ email: "admin@example.com" }, { $set: { role: "admin" } })
 * 4. Refresh page and try again
 */

/**
 * Issue: Admin can't login
 * 
 * Cause: Wrong credentials or admin user not created
 * 
 * Fix:
 * 1. Run: node seedAdmin.js
 * 2. Use credentials:
 *    - Email: admin@example.com
 *    - Password: admin123
 * 3. Check server logs for errors
 */

/**
 * Issue: Order doesn't update on user's page in real-time
 * 
 * Cause: WebSocket not connected or user offline
 * 
 * Fix:
 * 1. User can manually refresh page to see update
 * 2. Page auto-refreshes every 30 seconds
 * 3. Check browser DevTools > Network for WebSocket connection
 * 4. If WebSocket shows "closed", user might be offline
 */

/**
 * Issue: Order not created when user places order
 * 
 * Cause: User not logged in, cart empty, or validation error
 * 
 * Fix:
 * 1. Make sure user is logged in
 * 2. Add items to cart
 * 3. Fill all checkout fields
 * 4. Check server logs for error message
 */

// ====================
// 6. VERIFICATION CHECKLIST
// ====================

/*
✓ Admin user created (email: admin@example.com, role: "admin")
✓ Backend running on port 5000
✓ Frontend running on port 3000
✓ MongoDB connected
✓ User can register and login
✓ User can place orders (status: "pending")
✓ Admin can login
✓ Admin can see all orders
✓ Admin can update order status
✓ Order status shows correct value in database
✓ User can see updated status (after refresh or WebSocket)
*/

// ====================
// 7. DATABASE QUERIES
// ====================

/*
View all orders:
db.orders.find().pretty()

View orders by customer:
db.orders.find({ customerEmail: "testuser@gmail.com" }).pretty()

View order with status history:
db.orders.findOne({ _id: ObjectId("...") }, { statusHistory: 1, status: 1 })

View admin users:
db.users.find({ role: "admin" }).pretty()

View regular users:
db.users.find({ role: "user" }).pretty()
*/

// ====================
// 8. NEXT STEPS
// ====================

/*
After confirming basic flow works:

1. Test all status transitions (pending → processing → shipped, etc.)
2. Test order cancellation
3. Test multiple concurrent orders
4. Test with multiple admin users
5. Test WebSocket notifications
6. Test offline scenarios
7. Deploy to production with real database
*/

// ====================
// 9. FILES TO UNDERSTAND
// ====================

/*
Backend (Node.js):
- server/server.js : Main server file with order status route
- server/middleware/auth.js : Authentication validation
- server/models/Order.js : Order schema and methods
- server/models/User.js : User schema with role field

Frontend (React):
- src/components/Admin/Orders.js : Admin order management
- src/components/User/Orders.js : User order view
- src/context/AuthContext.js : Global auth state
- src/services/api.js : API service calls

Configuration:
- .env : Environment variables
- package.json : Dependencies and scripts
*/
