// DIAGNOSTIC COMMANDS AND LOGS
// ===========================

/**
 * ENABLE DEBUG LOGGING
 * 
 * Add this to the top of AdminOrders.js:
 */
const DEBUG_ORDERS = true;
const log = (msg, data) => {
  if (DEBUG_ORDERS) console.log(`[AdminOrders] ${msg}`, data || '');
};

// Then use: log('Status update started', { orderId, newStatus })

/**
 * CHECK ADMIN ROLE IN BROWSER CONSOLE
 */

// Get current user info:
console.log(JSON.parse(localStorage.getItem('user')));

// Get token:
console.log(localStorage.getItem('token'));

// Decode token (requires js-jwt library or manual decode):
// The JWT format is: header.payload.signature
// Payload is base64 encoded
const token = localStorage.getItem('token');
const payload = token.split('.')[1];
const decoded = JSON.parse(atob(payload));
console.log('Token decoded:', decoded); // Should show: { userId: "...", role: "admin" }

/**
 * TEST ADMIN LOGIN WITH CURL
 */

// curl -X POST http://localhost:5000/api/auth/admin/login \
//   -H "Content-Type: application/json" \
//   -d '{"email":"admin@example.com","password":"admin123"}'

// Expected response:
// {
//   "success": true,
//   "message": "Admin login successful",
//   "user": {
//     "id": "...",
//     "name": "Admin User",
//     "email": "admin@example.com",
//     "role": "admin",
//     ...
//   },
//   "token": "eyJhbGc..."
// }

/**
 * TEST ORDER STATUS UPDATE WITH CURL
 */

// 1. First login and get token
// TOKEN=$(curl -s -X POST http://localhost:5000/api/auth/admin/login \
//   -H "Content-Type: application/json" \
//   -d '{"email":"admin@example.com","password":"admin123"}' | jq -r '.token')

// 2. Then update order status with token
// curl -X PUT http://localhost:5000/api/orders/ORDER_ID_HERE/status \
//   -H "Content-Type: application/json" \
//   -H "Authorization: Bearer $TOKEN" \
//   -d '{"status":"processing","adminNotes":"Processing order"}'

// Expected response:
// {
//   "success": true,
//   "data": { /* updated order */ },
//   "message": "Order status updated to processing",
//   "newStatus": "processing"
// }

/**
 * CHECK SERVER LOGS FOR ADMIN STATUS UPDATE
 */

// Look for these logs in server console:
// 🔐 Auth user details: { userId: "...", email: "admin@example.com", role: "admin" }
// 📝 Admin status update request: { orderId: "...", status: "processing" }
// ✅ Order ... status updated from pending to processing

// If you see:
// ❌ Access denied: User role is "user"
// Then admin user doesn't have role: "admin" in database

/**
 * VERIFY USER ROLE IN DATABASE
 */

// Using MongoDB Compass:
// 1. Connect to mongodb://localhost:27017
// 2. Select database: inventoryms
// 3. Select collection: users
// 4. Find: { email: "admin@example.com" }
// 5. Check the "role" field - should be "admin"

// Using mongosh (command line):
// mongosh
// use inventoryms
// db.users.findOne({ email: "admin@example.com" })

// Using Node.js REPL in server directory:
// node
// const mongoose = require('mongoose');
// mongoose.connect('mongodb://localhost:27017/inventoryms');
// const User = require('./models/User');
// User.findOne({ email: "admin@example.com" }).then(user => console.log(user));

/**
 * FIX ADMIN ROLE IF NEEDED
 */

// Using MongoDB Compass:
// 1. Select the admin user document
// 2. Click the "update" button
// 3. Change role from "user" to "admin"
// 4. Click save

// Using mongosh:
// db.users.updateOne({ email: "admin@example.com" }, { $set: { role: "admin" } })

// Using Node.js:
// const mongoose = require('mongoose');
// const User = require('./models/User');
// mongoose.connect('mongodb://localhost:27017/inventoryms').then(() => {
//   User.updateOne({ email: "admin@example.com" }, { role: "admin" }, (err) => {
//     if (err) console.log('Error:', err);
//     else console.log('Updated!');
//     process.exit(0);
//   });
// });

/**
 * WEBSOCKET DEBUG
 */

// In browser console, check WebSocket connection:
// Look for messages like:
// 🔌 New client connected: socket_id
// 👤 User registered: user_email
// orderStatusUpdated event

// Add this to Orders.js to debug:
// const socket = io();
// socket.on('connect', () => console.log('✅ WebSocket connected'));
// socket.on('orderStatusUpdated', (data) => console.log('📡 Order updated:', data));

/**
 * CHECK SERVER PORT
 */

// Make sure backend is running on port 5000:
// netstat -an | grep 5000  (Linux/Mac)
// netstat -ano | findstr 5000  (Windows)

// Or in Node.js:
// http://localhost:5000/api/health should return status

/**
 * MONITOR BACKEND LOGS LIVE
 */

// In server directory:
// npm run dev  (or node server.js)
// Should see logs like:
// 🚀 Server running on port 5000
// ✅ MongoDB connected successfully

// When admin updates order, you should see:
// 🔐 Auth user details: { role: "admin" }
// 📝 Admin status update request: { status: "processing" }
// ✅ Order updated successfully
