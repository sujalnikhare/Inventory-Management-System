// DEBUG: Test order status update API call
// This script tests if the order status API is working correctly

const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
require('dotenv').config();

// Use fetch from node-fetch or built-in
const fetch = global.fetch || require('node-fetch');

async function testOrderStatusUpdate() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/inventoryms');
    console.log('✅ Connected to MongoDB');
    
    // Get admin user
    const User = require('./models/User');
    const admin = await User.findOne({ email: 'admin@example.com' });
    
    if (!admin) {
      console.error('❌ Admin user not found!');
      return;
    }
    
    console.log('✅ Admin user found');
    console.log('  ID:', admin._id);
    console.log('  Email:', admin.email);
    console.log('  Role:', admin.role);
    
    // Generate JWT token with correct field name: userId (not _id)
    const token = jwt.sign(
      { userId: admin._id, role: admin.role },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '24h' }
    );
    
    console.log('\n✅ JWT Token generated');
    console.log('Token payload: { userId, role }');
    
    // Get the order from the database
    const Order = require('./models/Order');
    const order = await Order.findOne({ orderNumber: 'ORD-1769518593280-717' });
    
    if (!order) {
      console.error('❌ Order not found!');
      return;
    }
    
    console.log('\n✅ Order found');
    console.log('  ID:', order._id);
    console.log('  Number:', order.orderNumber);
    console.log('  Customer:', order.customerName);
    console.log('  Current Status:', order.status);
    
    // Test the API call
    console.log('\n🔄 Testing API call to update order status...');
    console.log('Endpoint: PUT /api/orders/' + order._id + '/status');
    console.log('Payload: { status: "completed", adminNotes: "Test update" }');
    
    const response = await fetch(
      `http://localhost:5000/api/orders/${order._id}/status`,
      {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          status: 'completed',
          adminNotes: 'Test update from debug script'
        })
      }
    );
    
    const responseData = await response.json();
    
    console.log('\n✅ API call completed!');
    console.log('Response Status:', response.status);
    console.log('Response Data:', JSON.stringify(responseData, null, 2));
    
    if (!response.ok) {
      console.error('\n❌ API call failed!');
      console.error('Status:', response.status);
      console.error('Error:', responseData);
      return;
    }
    const updatedOrder = await Order.findById(order._id);
    console.log('\n✅ Database verification:');
    console.log('  New Status:', updatedOrder.status);
    console.log('  Updated At:', updatedOrder.updatedAt);
    
    if (updatedOrder.status === 'completed') {
      console.log('\n🎉 SUCCESS! Order status has been updated to "completed"');
    } else {
      console.log('\n❌ FAILED! Order status is still:', updatedOrder.status);
    }
    
  } catch (error) {
    console.error('\n❌ Error:', error.message);
    if (error.response) {
      console.error('Response Status:', error.response.status);
      console.error('Response Data:', error.response.data);
    }
    console.error('Full error:', error);
  } finally {
    await mongoose.connection.close();
    console.log('\n✅ MongoDB connection closed');
  }
}

// Run the test
testOrderStatusUpdate();
