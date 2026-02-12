const mongoose = require('mongoose');
require('dotenv').config();

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/inventoryms')
  .then(async () => {
    const Order = require('./models/Order');
    const orders = await Order.find({}).select('_id orderNumber customerName status createdAt updatedAt');
    
    console.log('\n📦 All Orders:');
    console.log('=====================================');
    orders.forEach(o => {
      console.log(`\nID: ${o._id}`);
      console.log(`  Order #: ${o.orderNumber}`);
      console.log(`  Customer: ${o.customerName}`);
      console.log(`  Status: ${o.status}`);
      console.log(`  Updated: ${o.updatedAt}`);
    });
    
    console.log('\n✅ Done!');
    mongoose.connection.close();
  })
  .catch(e => {
    console.error('Error:', e.message);
    process.exit(1);
  });
