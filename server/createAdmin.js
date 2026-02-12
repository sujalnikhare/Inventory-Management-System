// server/createAdmin.js - Run this file ONCE to create admin account
const mongoose = require('mongoose');
const User = require('./models/User');
require('dotenv').config();

// ✅ Admin credentials
const ADMIN_CREDENTIALS = {
  name: 'System Administrator',
  email: 'admin@admin.com',
  password: 'admin123',
  address: 'Admin Office, System Headquarters',
  role: 'admin'
};

const createAdmin = async () => {
  try {
    // Connect to MongoDB
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/inventoryms';
    await mongoose.connect(mongoUri);
    
    console.log('✅ Connected to MongoDB');
    
    // Check if admin already exists
    const existingAdmin = await User.findOne({ email: ADMIN_CREDENTIALS.email });
    
    if (existingAdmin) {
      console.log('⚠️  Admin account already exists:');
      console.log('   Email:', existingAdmin.email);
      console.log('   Name:', existingAdmin.name);
      console.log('   Role:', existingAdmin.role);
      console.log('\n✅ You can login with:');
      console.log('   Email: admin@admin.com');
      console.log('   Password: admin123');
      process.exit(0);
    }
    
    // Create new admin user
    const admin = new User(ADMIN_CREDENTIALS);
    await admin.save();
    
    console.log('\n🎉 SUCCESS! Admin account created:');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('   Email:    admin@admin.com');
    console.log('   Password: admin123');
    console.log('   Role:     admin');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('\n✅ You can now login at: http://localhost:3000/admin/login');
    console.log('⚠️  Please change the password after first login!');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error creating admin:', error);
    process.exit(1);
  }
};

// Run the script
createAdmin();