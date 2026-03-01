const mongoose = require('mongoose');
const Task = require('../models/Task');
const User = require('../models/User');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const testVolunteerTasks = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Find volunteer user
    const volunteer = await User.findOne({ email: 'bob@techfest.com' });
    if (!volunteer) {
      console.log('Volunteer user not found');
      return;
    }
    console.log('Found volunteer:', volunteer.name, 'ID:', volunteer._id);

    // Test the exact same query as the API
    const filter = { assignedTo: volunteer._id };
    console.log('Using filter:', filter);

    const [
      totalTasks,
      todoTasks,
      inProgressTasks,
      completedTasks
    ] = await Promise.all([
      Task.countDocuments(filter),
      Task.countDocuments({ ...filter, status: 'todo' }),
      Task.countDocuments({ ...filter, status: 'in_progress' }),
      Task.countDocuments({ ...filter, status: 'completed' })
    ]);

    console.log('Direct database query results:');
    console.log('Total Tasks:', totalTasks);
    console.log('To Do:', todoTasks);
    console.log('In Progress:', inProgressTasks);
    console.log('Completed:', completedTasks);

    // Also fetch the actual tasks
    const tasks = await Task.find(filter)
      .populate('event', 'name')
      .populate('assignedTo', 'name email')
      .populate('assignedBy', 'name email');

    console.log('\nActual tasks found:');
    tasks.forEach((task, index) => {
      console.log(`${index + 1}. ${task.title} - Status: ${task.status}`);
    });

  } catch (error) {
    console.error('Error testing volunteer tasks:', error);
  } finally {
    await mongoose.disconnect();
  }
};

testVolunteerTasks();
