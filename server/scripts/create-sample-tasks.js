const mongoose = require('mongoose');
const Task = require('../models/Task');
const Event = require('../models/Event');
const User = require('../models/User');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const createSampleTasks = async () => {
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

    // Find or create a sample event
    let event = await Event.findOne({ name: 'Tech Fest 2024' });
    if (!event) {
      // Find an admin user to be the organizer
      const admin = await User.findOne({ role: 'admin' });
      
      event = new Event({
        name: 'Tech Fest 2024',
        description: 'Annual Technology Festival',
        startDate: new Date('2024-03-15'),
        endDate: new Date('2024-03-17'),
        registrationDeadline: new Date('2024-03-10'),
        venue: 'Main Auditorium',
        category: 'workshop',
        type: 'individual',
        status: 'draft',
        organizer: admin ? admin._id : volunteer._id,
        maxParticipants: 100,
        registrationFee: 50,
        tags: ['tech', 'workshop', 'annual']
      });
      await event.save();
      console.log('Created sample event');
    }

    // Create sample tasks for the volunteer
    const sampleTasks = [
      {
        title: 'Setup Registration Desk',
        description: 'Set up the registration desk with computers and forms',
        event: event._id,
        assignedTo: volunteer._id,
        assignedBy: volunteer._id, // For testing, assign to self
        category: 'setup',
        priority: 'high',
        status: 'todo',
        startDate: new Date('2024-03-15'),
        dueDate: new Date('2024-03-15'),
        estimatedHours: 4,
        tags: ['setup', 'registration']
      },
      {
        title: 'Welcome Participants',
        description: 'Greet and guide participants to their respective areas',
        event: event._id,
        assignedTo: volunteer._id,
        assignedBy: volunteer._id,
        category: 'coordination',
        priority: 'medium',
        status: 'in_progress',
        startDate: new Date('2024-03-15'),
        dueDate: new Date('2024-03-16'),
        estimatedHours: 6,
        tags: ['coordination', 'welcome']
      },
      {
        title: 'Clean Up Venue',
        description: 'Clean and organize the venue after the event',
        event: event._id,
        assignedTo: volunteer._id,
        assignedBy: volunteer._id,
        category: 'logistics',
        priority: 'low',
        status: 'completed',
        startDate: new Date('2024-03-17'),
        dueDate: new Date('2024-03-17'),
        estimatedHours: 2,
        tags: ['cleanup', 'logistics']
      }
    ];

    // Clear existing tasks for this volunteer
    await Task.deleteMany({ assignedTo: volunteer._id });

    // Insert new tasks
    const createdTasks = await Task.insertMany(sampleTasks);
    console.log(`Created ${createdTasks.length} sample tasks for ${volunteer.name}`);

    // Update user's assigned tasks
    await User.findByIdAndUpdate(volunteer._id, {
      assignedTasks: createdTasks.map(task => task._id)
    });

    console.log('Sample tasks created successfully!');
    
    // Test the stats query
    const stats = await Promise.all([
      Task.countDocuments({ assignedTo: volunteer._id }),
      Task.countDocuments({ assignedTo: volunteer._id, status: 'todo' }),
      Task.countDocuments({ assignedTo: volunteer._id, status: 'in_progress' }),
      Task.countDocuments({ assignedTo: volunteer._id, status: 'completed' })
    ]);

    console.log('Stats verification:');
    console.log('Total Tasks:', stats[0]);
    console.log('To Do:', stats[1]);
    console.log('In Progress:', stats[2]);
    console.log('Completed:', stats[3]);

  } catch (error) {
    console.error('Error creating sample tasks:', error);
  } finally {
    await mongoose.disconnect();
  }
};

createSampleTasks();
