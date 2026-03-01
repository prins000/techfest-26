const mongoose = require('mongoose');
const User = require('../models/User');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const testProfileUpdate = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Test profile update for different user types
    const users = await User.find({});
    console.log(`\n=== Testing Profile Updates for ${users.length} Users ===`);

    for (const user of users) {
      console.log(`\n--- Testing: ${user.name} (${user.role}) ---`);
      
      try {
        // Simulate profile update data
        const updateData = {
          name: user.name,
          phone: user.phone,
          department: user.department,
          year: user.year
        };

        // Test the update (similar to the auth endpoint)
        const updatedUser = await User.findById(user._id);
        
        if (updateData.name) updatedUser.name = updateData.name;
        if (updateData.phone) updatedUser.phone = updateData.phone;
        if (updateData.department) updatedUser.department = updateData.department;
        if (updateData.year) updatedUser.year = updateData.year;

        await updatedUser.save();
        
        console.log(`✅ ${user.name} - Profile update successful`);
        
      } catch (error) {
        console.log(`❌ ${user.name} - Profile update failed:`, error.message);
        if (error.errors) {
          Object.keys(error.errors).forEach(key => {
            console.log(`   - ${key}: ${error.errors[key].message}`);
          });
        }
      }
    }

    // Test specific edge cases
    console.log('\n=== Testing Edge Cases ===');
    
    // Test invalid year
    try {
      const testUser = await User.findOne({ email: 'bob@techfest.com' });
      testUser.year = '5th'; // Invalid year
      await testUser.save();
      console.log('❌ Invalid year test - Should have failed but passed');
    } catch (error) {
      console.log('✅ Invalid year test - Correctly failed:', error.message);
    }

    // Test empty required fields
    try {
      const testUser = await User.findOne({ email: 'bob@techfest.com' });
      testUser.phone = ''; // Empty required field
      await testUser.save();
      console.log('❌ Empty field test - Should have failed but passed');
    } catch (error) {
      console.log('✅ Empty field test - Correctly failed:', error.message);
    }

  } catch (error) {
    console.error('Test script error:', error);
  } finally {
    await mongoose.disconnect();
  }
};

testProfileUpdate();
