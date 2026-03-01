const mongoose = require('mongoose');
const Notification = require('../models/Notification');
const User = require('../models/User');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const createSampleNotifications = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Find volunteer user
    const volunteer = await User.findOne({ email: 'bob@techfest.com' });
    if (!volunteer) {
      console.log('Volunteer user not found');
      return;
    }
    console.log('Found volunteer:', volunteer.name);

    // Create sample notifications
    const sampleNotifications = [
      {
        recipient: volunteer._id,
        sender: volunteer._id, // For testing, send to self
        title: 'New Task Assigned',
        message: 'You have been assigned a new task: "Setup Registration Desk"',
        type: 'task_update',
        category: 'task',
        isRead: false
      },
      {
        recipient: volunteer._id,
        sender: volunteer._id,
        title: 'Task Completed',
        message: 'Great job! You completed the "Clean Up Venue" task.',
        type: 'success',
        category: 'task',
        isRead: false
      },
      {
        recipient: volunteer._id,
        sender: volunteer._id,
        title: 'Meeting Reminder',
        message: 'Volunteer meeting tomorrow at 10 AM in the main auditorium.',
        type: 'reminder',
        category: 'reminder',
        isRead: true
      },
      {
        recipient: volunteer._id,
        sender: volunteer._id,
        title: 'Training Session',
        message: 'Thank you for attending the event management training session.',
        type: 'success',
        category: 'system',
        isRead: true
      }
    ];

    // Clear existing notifications for this volunteer
    await Notification.deleteMany({ recipient: volunteer._id });

    // Insert new notifications
    const createdNotifications = await Notification.insertMany(sampleNotifications);
    console.log(`Created ${createdNotifications.length} sample notifications for ${volunteer.name}`);

    // Test the clear-all endpoint
    const beforeCount = await Notification.countDocuments({ recipient: volunteer._id });
    console.log('Notifications before clear-all:', beforeCount);

    // Simulate the clear-all operation
    await Notification.deleteMany({ recipient: volunteer._id });
    
    const afterCount = await Notification.countDocuments({ recipient: volunteer._id });
    console.log('Notifications after clear-all:', afterCount);

    // Recreate notifications for testing
    await Notification.insertMany(sampleNotifications);
    console.log('Recreated notifications for testing');

  } catch (error) {
    console.error('Error creating sample notifications:', error);
  } finally {
    await mongoose.disconnect();
  }
};

createSampleNotifications();
