const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Import models
const User = require('../models/User');
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const Task = require('../models/Task');
const Notification = require('../models/Notification');

// Sample data
const sampleUsers = [
  {
    name: 'Super Admin',
    email: 'admin@techfest.com',
    password: 'admin123',
    phone: '9876543210',
    department: 'Computer Science',
    year: 'Faculty',
    collegeId: 'ADMIN001',
    role: 'super_admin'
  },
  {
    name: 'John Admin',
    email: 'john@techfest.com',
    password: 'admin123',
    phone: '9876543211',
    department: 'Computer Science',
    year: 'Faculty',
    collegeId: 'ADMIN002',
    role: 'admin'
  },
  {
    name: 'Dr. Sarah Smith',
    email: 'sarah@techfest.com',
    password: 'faculty123',
    phone: '9876543212',
    department: 'Computer Science',
    year: 'Faculty',
    collegeId: 'FAC001',
    role: 'faculty_coordinator'
  },
  {
    name: 'Mike Johnson',
    email: 'mike@techfest.com',
    password: 'club123',
    phone: '9876543213',
    department: 'Computer Science',
    year: '3rd',
    collegeId: 'STU001',
    role: 'club_coordinator'
  },
  {
    name: 'Alice Brown',
    email: 'alice@techfest.com',
    password: 'lead123',
    phone: '9876543214',
    department: 'Information Technology',
    year: '3rd',
    collegeId: 'STU002',
    role: 'team_lead'
  },
  {
    name: 'Bob Wilson',
    email: 'bob@techfest.com',
    password: 'volunteer123',
    phone: '9876543215',
    department: 'Electronics',
    year: '2nd',
    collegeId: 'STU003',
    role: 'volunteer'
  },
  {
    name: 'Emma Davis',
    email: 'emma@techfest.com',
    password: 'ambassador123',
    phone: '9876543216',
    department: 'Mechanical',
    year: '2nd',
    collegeId: 'STU004',
    role: 'campus_ambassador'
  }
];

const sampleEvents = [
  {
    name: 'Hackathon 2024',
    description: '24-hour coding competition to build innovative solutions',
    category: 'technical',
    type: 'team',
    maxTeamSize: 4,
    minTeamSize: 2,
    maxParticipants: 100,
    registrationFee: 500,
    prizePool: 50000,
    startDate: new Date('2024-03-15T09:00:00'),
    endDate: new Date('2024-03-16T18:00:00'),
    venue: 'Computer Lab',
    registrationDeadline: new Date('2024-03-10T23:59:59'),
    status: 'published',
    approvalRequired: true,
    tags: ['coding', 'competition', 'innovation'],
    visibility: 'public'
  },
  {
    name: 'Tech Workshop: AI & Machine Learning',
    description: 'Hands-on workshop on AI and ML fundamentals',
    category: 'workshop',
    type: 'individual',
    maxParticipants: 50,
    registrationFee: 200,
    startDate: new Date('2024-03-20T10:00:00'),
    endDate: new Date('2024-03-20T16:00:00'),
    venue: 'Seminar Hall A',
    registrationDeadline: new Date('2024-03-18T23:59:59'),
    status: 'published',
    approvalRequired: false,
    tags: ['AI', 'ML', 'workshop'],
    visibility: 'public'
  },
  {
    name: 'Cultural Night',
    description: 'Evening of music, dance, and drama performances',
    category: 'cultural',
    type: 'team',
    maxTeamSize: 10,
    minTeamSize: 1,
    maxParticipants: 200,
    registrationFee: 100,
    startDate: new Date('2024-03-25T18:00:00'),
    endDate: new Date('2024-03-25T22:00:00'),
    venue: 'Auditorium',
    registrationDeadline: new Date('2024-03-23T23:59:59'),
    status: 'published',
    approvalRequired: false,
    tags: ['culture', 'music', 'dance'],
    visibility: 'public'
  }
];

const sampleTasks = [
  {
    title: 'Setup Hackathon venue',
    description: 'Arrange computers, networking, and seating for hackathon',
    category: 'setup',
    priority: 'high',
    startDate: new Date('2024-03-14T09:00:00'),
    dueDate: new Date('2024-03-14T18:00:00'),
    estimatedHours: 8,
    status: 'todo',
    tags: ['hackathon', 'setup']
  },
  {
    title: 'Manage event registrations',
    description: 'Review and approve hackathon team registrations',
    category: 'management',
    priority: 'medium',
    startDate: new Date('2024-03-10T09:00:00'),
    dueDate: new Date('2024-03-12T18:00:00'),
    estimatedHours: 4,
    status: 'in_progress',
    tags: ['registrations', 'approval']
  },
  {
    title: 'Promote Tech Workshop',
    description: 'Create and distribute promotional materials for AI workshop',
    category: 'promotion',
    priority: 'medium',
    startDate: new Date('2024-03-12T09:00:00'),
    dueDate: new Date('2024-03-17T18:00:00'),
    estimatedHours: 6,
    status: 'todo',
    tags: ['promotion', 'workshop']
  }
];

const sampleNotifications = [
  {
    title: 'Welcome to TechFest 2024',
    message: 'Get ready for an exciting tech festival filled with competitions, workshops, and cultural events!',
    type: 'announcement',
    category: 'announcement',
    priority: 'high'
  },
  {
    title: 'Hackathon Registration Open',
    message: 'Registrations for Hackathon 2024 are now open. Form your teams and register before March 10th!',
    type: 'info',
    category: 'event',
    priority: 'medium'
  },
  {
    title: 'Volunteer Meeting',
    message: 'Mandatory volunteer meeting tomorrow at 10 AM in the main auditorium.',
    type: 'reminder',
    category: 'reminder',
    priority: 'high'
  }
];

async function seedDatabase() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Clear existing data
    await User.deleteMany({});
    await Event.deleteMany({});
    await Registration.deleteMany({});
    await Task.deleteMany({});
    await Notification.deleteMany({});
    console.log('Cleared existing data');

    // Create users
    const createdUsers = [];
    for (const userData of sampleUsers) {
      const user = new User(userData);
      await user.save();
      createdUsers.push(user);
      console.log(`Created user: ${user.name} (${user.role})`);
    }

    // Create events
    const createdEvents = [];
    for (let i = 0; i < sampleEvents.length; i++) {
      const eventData = sampleEvents[i];
      eventData.organizer = createdUsers[1]._id; // John Admin
      eventData.facultyCoordinator = createdUsers[2]._id; // Dr. Sarah Smith
      
      if (i === 0) {
        eventData.clubCoordinator = createdUsers[3]._id; // Mike Johnson
        eventData.teamLeads = [createdUsers[4]._id]; // Alice Brown
        eventData.volunteers = [createdUsers[5]._id]; // Bob Wilson
      }
      
      const event = new Event(eventData);
      await event.save();
      createdEvents.push(event);
      console.log(`Created event: ${event.name}`);
    }

    // Create tasks
    for (let i = 0; i < sampleTasks.length; i++) {
      const taskData = sampleTasks[i];
      taskData.event = createdEvents[0]._id; // Hackathon
      taskData.assignedBy = createdUsers[1]._id; // John Admin
      
      if (i === 0) {
        taskData.assignedTo = createdUsers[5]._id; // Bob Wilson (volunteer)
      } else if (i === 1) {
        taskData.assignedTo = createdUsers[4]._id; // Alice Brown (team lead)
      } else {
        taskData.assignedTo = createdUsers[3]._id; // Mike Johnson (club coordinator)
      }
      
      const task = new Task(taskData);
      await task.save();
      console.log(`Created task: ${task.title}`);
    }

    // Create sample registrations
    const sampleRegistration = {
      event: createdEvents[0]._id,
      type: 'team',
      teamName: 'Code Warriors',
      teamLeader: createdUsers[5]._id,
      teamMembers: [
        {
          user: createdUsers[5]._id,
          name: 'Bob Wilson',
          email: 'bob@techfest.com',
          phone: '9876543215',
          collegeId: 'STU003',
          department: 'Electronics',
          year: '2nd'
        },
        {
          user: createdUsers[6]._id,
          name: 'Emma Davis',
          email: 'emma@techfest.com',
          phone: '9876543216',
          collegeId: 'STU004',
          department: 'Mechanical',
          year: '2nd'
        }
      ],
      paymentStatus: 'paid',
      paymentAmount: 500,
      paymentMethod: 'online',
      status: 'approved',
      approvalDate: new Date(),
      approvedBy: createdUsers[2]._id
    };

    const registration = new Registration(sampleRegistration);
    await registration.save();
    console.log('Created sample registration');

    // Update event participant count
    await Event.findByIdAndUpdate(createdEvents[0]._id, {
      $inc: { currentParticipants: 2 }
    });

    // Create notifications for all users
    for (const user of createdUsers) {
      for (const notifData of sampleNotifications) {
        const notification = new Notification({
          ...notifData,
          recipient: user._id,
          sender: createdUsers[0]._id // Super Admin
        });
        await notification.save();
      }
    }
    console.log('Created notifications');

    console.log('\n✅ Database seeded successfully!');
    console.log('\n📝 Login Credentials:');
    console.log('Super Admin: admin@techfest.com / admin123');
    console.log('Admin: john@techfest.com / admin123');
    console.log('Faculty: sarah@techfest.com / faculty123');
    console.log('Club Coordinator: mike@techfest.com / club123');
    console.log('Team Lead: alice@techfest.com / lead123');
    console.log('Volunteer: bob@techfest.com / volunteer123');
    console.log('Campus Ambassador: emma@techfest.com / ambassador123');

  } catch (error) {
    console.error('Error seeding database:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

// Run the seed function
seedDatabase();
