const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('../models/User');

dotenv.config();

const createAdminUser = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI, { useNewUrlParser: true, useUnifiedTopology: true });
    console.log('✅ Connected to MongoDB');

    const adminEmail = (process.env.ADMIN_EMAIL || 'admin@shopkaro.com').trim().toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD || 'seller123';
    const adminName = process.env.ADMIN_NAME || 'Shop Karo Store';
    const adminPhone = process.env.ADMIN_PHONE || '+91-1234567890';
    const adminUsername = (process.env.ADMIN_USERNAME || 'admin').trim().toLowerCase();

    // Delete existing admin if any
    await User.deleteOne({ email: adminEmail });
    console.log(`✅ Cleared old admin user (${adminEmail})`);

    // Create admin user
    const adminUser = new User({
      name: adminName,
      email: adminEmail,
      username: adminUsername,
      phone: adminPhone,
      password: adminPassword, // This will be hashed by the pre-save hook
      role: 'admin',
      emailVerified: true,
      verificationStatus: 'verified'
    });

    await adminUser.save();
    console.log('✅ Admin user created successfully!');
    console.log(`Email: ${adminEmail}`);
    console.log(`Username: ${adminUsername}`);
    console.log('Role: admin');

    mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
};

createAdminUser();
