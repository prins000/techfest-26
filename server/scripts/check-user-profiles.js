const mongoose = require('mongoose');
const User = require('../models/User');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const checkUserProfiles = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Find all users and check their data
    const users = await User.find({});
    console.log(`Found ${users.length} users in database`);

    for (const user of users) {
      console.log(`\n=== User: ${user.name} (${user.email}) ===`);
      console.log(`Role: ${user.role}`);
      console.log(`Phone: ${user.phone || 'MISSING'}`);
      console.log(`Department: ${user.department || 'MISSING'}`);
      console.log(`Year: ${user.year || 'MISSING'}`);
      console.log(`College ID: ${user.collegeId || 'MISSING'}`);
      
      // Check for validation issues
      const issues = [];
      if (!user.phone) issues.push('phone is required');
      if (!user.department) issues.push('department is required');
      if (!user.year) issues.push('year is required');
      if (!user.collegeId) issues.push('collegeId is required');
      
      if (issues.length > 0) {
        console.log(`❌ ISSUES: ${issues.join(', ')}`);
      } else {
        console.log('✅ All required fields present');
      }
    }

    // Test a profile update
    console.log('\n=== Testing Profile Update ===');
    const testUser = await User.findOne({ email: 'bob@techfest.com' });
    if (testUser) {
      console.log('Testing update for:', testUser.name);
      
      try {
        const updatedUser = await User.findByIdAndUpdate(
          testUser._id,
          { name: testUser.name + ' (Test)' },
          { new: true, runValidators: true }
        ).select('-password');
        
        console.log('✅ Update successful:', updatedUser.name);
        
        // Revert the change
        await User.findByIdAndUpdate(
          testUser._id,
          { name: testUser.name },
          { new: true, runValidators: true }
        );
        console.log('✅ Reverted successfully');
        
      } catch (error) {
        console.log('❌ Update failed:', error.message);
        console.log('Error details:', error.errors);
      }
    }

  } catch (error) {
    console.error('Error checking user profiles:', error);
  } finally {
    await mongoose.disconnect();
  }
};

checkUserProfiles();
