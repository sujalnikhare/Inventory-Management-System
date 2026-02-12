// Seed Admin User Script
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const User = require('./models/User');

const seedAdmin = async () => {
  try {
    console.log('🔄 Connecting to MongoDB...');
    
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/inventoryms');
    console.log('✅ Connected to MongoDB');

    // Check if admin already exists
    const existingAdmin = await User.findOne({ email: 'admin@example.com' });
    if (existingAdmin) {
      console.log('⚠️  Admin already exists with email: admin@example.com');
      console.log('   To login use:');
      console.log('   📧 Email: admin@example.com');
      console.log('   🔐 Password: admin123');
      await mongoose.disconnect();
      return;
    }

    // Create admin user
    console.log('🛡️  Creating admin user...');
    
    // Hash password manually (pre('save') hook will hash it again, but we'll use plain)
    const adminUser = new User({
      name: 'Admin User',
      email: 'admin@example.com',
      password: 'admin123', // Plain password - will be hashed by pre('save') hook
      address: 'Admin Address, City, State 12345',
      phone: '9999999999',
      role: 'admin'
    });

    await adminUser.save();
    
    console.log('✅ Admin user created successfully!');
    console.log('\n📋 Admin Login Credentials:');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('📧 Email:    admin@example.com');
    console.log('🔐 Password: admin123');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('\n🌐 Login URL: http://localhost:3000/admin/login');
    console.log('\n💡 Tip: Change password after first login for security!');

    await mongoose.disconnect();
    console.log('\n✅ Disconnected from MongoDB');

  } catch (error) {
    console.error('❌ Error seeding admin:', error);
    await mongoose.disconnect();
    process.exit(1);
  }
};

// Run the seed function
seedAdmin();
