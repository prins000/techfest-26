# Tech Fest Management System - Server

A comprehensive backend system for managing tech festivals with role-based access control, event management, registration system, and task management.

## Features

- **Role-Based Access Control**: Super Admin, Admin, Faculty Coordinator, Club Coordinator, Team Lead, Volunteer, Campus Ambassador
- **Event Management**: Create, edit, delete events with scheduling and registration limits
- **Registration System**: Individual and team registrations with approval workflow
- **Task Management**: Assign tasks to volunteers with deadline tracking
- **Notification System**: Email and in-app notifications
- **Payment Integration**: Handle event registration payments
- **Reporting & Analytics**: Comprehensive reports and insights
- **Referral System**: Campus ambassador referral tracking

## Tech Stack

- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM for MongoDB
- **JWT** - Authentication
- **bcryptjs** - Password hashing
- **multer** - File uploads
- **nodemailer** - Email sending

## Getting Started

### Prerequisites

- Node.js (v16 or higher)
- MongoDB
- npm or yarn

### Installation

1. Clone the repository
2. Navigate to the server directory
3. Install dependencies:
   ```bash
   npm install
   ```

### Environment Variables

Create a `.env` file in the root directory:

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/techfest
JWT_SECRET=your_jwt_secret_key_here_change_in_production
JWT_EXPIRE=7d

# Email Configuration
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password

# File Upload
MAX_FILE_SIZE=5000000
UPLOAD_PATH=uploads/

# Rate Limiting
RATE_LIMIT_WINDOW=15
RATE_LIMIT_MAX=100
```

### Database Setup

1. Make sure MongoDB is running on your system
2. The application will automatically create the database on first run

### Seed Database

To populate the database with sample data:

```bash
npm run seed
```

This will create:
- Sample users with different roles
- Sample events
- Sample tasks
- Sample registrations
- Sample notifications

### Running the Server

```bash
# Development mode
npm run dev

# Production mode
npm start
```

The server will start on `http://localhost:5000`

## API Documentation

### Authentication Endpoints

- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/profile` - Update user profile
- `POST /api/auth/change-password` - Change password

### User Endpoints

- `GET /api/users` - Get all users (Super Admin only)
- `POST /api/users` - Create user (Super Admin only)
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user (Super Admin only)
- `GET /api/users/stats` - Get user statistics

### Event Endpoints

- `GET /api/events` - Get all events
- `POST /api/events` - Create event
- `GET /api/events/:id` - Get event details
- `PUT /api/events/:id` - Update event
- `DELETE /api/events/:id` - Delete event
- `GET /api/events/stats` - Get event statistics

### Registration Endpoints

- `GET /api/registrations` - Get all registrations
- `POST /api/registrations` - Create registration
- `GET /api/registrations/:id` - Get registration details
- `PUT /api/registrations/:id/approve` - Approve registration
- `PUT /api/registrations/:id/reject` - Reject registration

### Task Endpoints

- `GET /api/tasks` - Get all tasks
- `POST /api/tasks` - Create task
- `GET /api/tasks/:id` - Get task details
- `PUT /api/tasks/:id` - Update task
- `DELETE /api/tasks/:id` - Delete task

### Notification Endpoints

- `GET /api/notifications` - Get user notifications
- `POST /api/notifications` - Create notification
- `PUT /api/notifications/:id/read` - Mark notification as read

## Project Structure

```
server/
├── models/                 # Database models
│   ├── User.js
│   ├── Event.js
│   ├── Registration.js
│   ├── Task.js
│   └── Notification.js
├── routes/                 # API routes
│   ├── auth.js
│   ├── users.js
│   ├── events.js
│   ├── registrations.js
│   ├── tasks.js
│   └── notifications.js
├── middleware/             # Custom middleware
│   └── auth.js
├── scripts/               # Utility scripts
│   └── seed.js
├── uploads/               # File upload directory
├── .env                   # Environment variables
├── package.json
└── server.js              # Main server file
```

## Security Features

- JWT-based authentication
- Password hashing with bcrypt
- Rate limiting to prevent abuse
- Input validation and sanitization
- Role-based access control
- CORS configuration
- Helmet for security headers

## Error Handling

The API includes comprehensive error handling with:
- Validation errors
- Authentication errors
- Authorization errors
- Database errors
- File upload errors

All errors return consistent JSON responses with appropriate HTTP status codes.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License.
