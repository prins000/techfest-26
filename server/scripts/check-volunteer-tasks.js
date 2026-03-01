const mongoose = require('mongoose');
const Task = require('../models/Task');
const User = require('../models/User');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const checkVolunteerTasks = async () => {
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

    // Check tasks assigned to volunteer
    const tasks = await Task.find({ assignedTo: volunteer._id });
    // .populate('event', 'name')
    // .populate('assignedBy', 'name email');

    console.log(`Found ${tasks.length} tasks assigned to volunteer:`);
    tasks.forEach((task, index) => {
      console.log(`${index + 1}. ${task.title} - Status: ${task.status} - Priority: ${task.priority}`);
    });

    // Test the exact API queries
    const filter = { assignedTo: volunteer._id };
    const [totalTasks, todoTasks, inProgressTasks, completedTasks] = await Promise.all([
      Task.countDocuments(filter),
      Task.countDocuments({ ...filter, status: 'todo' }),
      Task.countDocuments({ ...filter, status: 'in_progress' }),
      Task.countDocuments({ ...filter, status: 'completed' })
    ]);

    console.log('\nAPI Query Results:');
    console.log('Total Tasks:', totalTasks);
    console.log('To Do:', todoTasks);
    console.log('In Progress:', inProgressTasks);
    console.log('Completed:', completedTasks);

  } catch (error) {
    console.error('Error checking volunteer tasks:', error);
  } finally {
    await mongoose.disconnect();
  }
};

checkVolunteerTasks();
