# Tech Fest Management System

A comprehensive web application for managing tech festivals with role-based access control, event management, registration system, and task management.

## 🚀 Features

### User Roles & Permissions
- **Super Admin**: Full system access, user management, all permissions
- **Admin**: Event management, registration approvals, task assignment
- **Faculty Coordinator**: Monitor assigned events, approve registrations
- **Club Coordinator**: Manage club events, volunteers, registrations
- **Team Lead**: Manage team members, track assigned tasks
- **Volunteer**: View assigned tasks, update progress
- **Campus Ambassador**: Unique referral codes, track referrals & earnings

### Core Features
- **Authentication System**: Secure login/logout with JWT
- **Event Management**: Create, edit, delete events with scheduling
- **Registration System**: Individual & team registration with approval workflow
- **Task Management**: Assign tasks, set deadlines, track status
- **Dashboard & Reports**: Role-based dashboards with comprehensive analytics
- **Notification System**: Email & in-app notifications
- **Referral System**: Campus ambassador referral tracking with rewards

### Technical Features
- **Responsive Design**: Mobile-first approach with Tailwind CSS
- **Real-time Updates**: Live notifications and status updates
- **Data Visualization**: Charts and analytics for insights
- **File Upload**: Event posters and document management
- **Search & Filtering**: Advanced filtering for all major entities
- **Pagination**: Efficient data handling for large datasets

## 🛠 Tech Stack

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - Database with Mongoose ODM
- **JWT** - Authentication & authorization
- **bcryptjs** - Password hashing
- **multer** - File uploads
- **nodemailer** - Email notifications

### Frontend
- **React 18** - UI framework with hooks
- **Vite** - Build tool & dev server
- **React Router** - Client-side routing
- **Tailwind CSS** - Utility-first CSS framework
- **Axios** - HTTP client
- **React Hook Form** - Form management
- **Lucide React** - Icon library
- **React Hot Toast** - Notification system

## 📁 Project Structure

```
techfest-26/
├── server/                 # Backend application
│   ├── models/            # Database models
│   ├── routes/            # API routes
│   ├── middleware/        # Custom middleware
│   ├── scripts/           # Utility scripts
│   ├── uploads/           # File upload directory
│   ├── .env              # Environment variables
│   ├── package.json       # Dependencies
│   └── server.js         # Main server file
├── client/                # Frontend application
│   ├── src/
│   │   ├── components/   # Reusable components
│   │   ├── contexts/     # React contexts
│   │   ├── pages/        # Page components
│   │   ├── hooks/        # Custom hooks
│   │   ├── services/     # API services
│   │   ├── utils/        # Utility functions
│   │   └── styles/       # Global styles
│   ├── public/           # Static assets
│   ├── package.json      # Dependencies
│   └── vite.config.js   # Build configuration
└── README.md             # This file
```

## 🚀 Getting Started

### Prerequisites
- Node.js (v16 or higher)
- MongoDB
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd techfest-26
   ```

2. **Install server dependencies**
   ```bash
   cd server
   npm install
   ```

3. **Install client dependencies**
   ```bash
   cd client
   npm install
   ```

4. **Setup environment variables**
   ```bash
   # In server directory
   cp .env.example .env
   # Edit .env with your configuration
   ```

5. **Start MongoDB**
   ```bash
   mongod
   ```

6. **Seed the database** (optional)
   ```bash
   cd server
   npm run seed
   ```

7. **Start the applications**
   ```bash
   # Terminal 1 - Start server
   cd server
   npm run dev

   # Terminal 2 - Start client
   cd client
   npm run dev
   ```

### Access Points
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:5000
- **API Documentation**: http://localhost:5000/api/health

## 📱 Default Login Credentials

After running the seed script, you can use these credentials:

### Super Admin
- **Email**: admin@techfest.com
- **Password**: admin123

### Admin
- **Email**: john@techfest.com
- **Password**: admin123

### Faculty Coordinator
- **Email**: sarah@techfest.com
- **Password**: faculty123

### Club Coordinator
- **Email**: mike@techfest.com
- **Password**: club123

### Team Lead
- **Email**: alice@techfest.com
- **Password**: lead123

### Volunteer
- **Email**: bob@techfest.com
- **Password**: volunteer123

### Campus Ambassador
- **Email**: emma@techfest.com
- **Password**: ambassador123

## 🎯 Key Features Explained

### Role-Based Access Control
- Each role has specific permissions and dashboard
- Secure middleware prevents unauthorized access
- Granular permission system for fine-grained control

### Event Management
- Create events with detailed information
- Schedule management with conflict detection
- Registration limits and deadline management
- File upload for event posters
- Category-based organization

### Registration System
- Individual and team registration support
- Approval workflow for admin review
- Payment integration (configurable)
- Referral code support
- Real-time status tracking

### Task Management
- Assign tasks to volunteers and team members
- Priority-based task organization
- Progress tracking with status updates
- Deadline management with overdue notifications
- Comment system for collaboration

### Dashboard Analytics
- Real-time statistics for all entities
- Visual charts and graphs
- Export functionality for reports
- Performance metrics and KPIs

### Notification System
- Real-time in-app notifications
- Email notifications for important events
- Categorized notifications (system, event, task, etc.)
- Read/unread status tracking

## 🔧 Development

### Available Scripts

#### Server
```bash
npm start          # Production mode
npm run dev        # Development mode with nodemon
npm run seed       # Populate database with sample data
```

#### Client
```bash
npm run dev        # Development server
npm run build      # Production build
npm run preview    # Preview production build
npm run lint       # Run ESLint
```

### API Endpoints

#### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/profile` - Update profile
- `POST /api/auth/change-password` - Change password

#### Events
- `GET /api/events` - Get all events
- `POST /api/events` - Create event
- `GET /api/events/:id` - Get event details
- `PUT /api/events/:id` - Update event
- `DELETE /api/events/:id` - Delete event

#### Registrations
- `GET /api/registrations` - Get registrations
- `POST /api/registrations` - Create registration
- `PUT /api/registrations/:id/approve` - Approve registration
- `PUT /api/registrations/:id/reject` - Reject registration

#### Tasks
- `GET /api/tasks` - Get tasks
- `POST /api/tasks` - Create task
- `PUT /api/tasks/:id` - Update task
- `POST /api/tasks/:id/comments` - Add comment

#### Notifications
- `GET /api/notifications` - Get user notifications
- `PUT /api/notifications/:id/read` - Mark as read
- `POST /api/notifications/broadcast` - Broadcast notification

## 🔒 Security Features

- JWT-based authentication
- Password hashing with bcrypt
- Rate limiting to prevent abuse
- Input validation and sanitization
- CORS configuration
- Helmet for security headers
- Role-based access control
- File upload restrictions

## 📊 Database Schema

### Users
- Authentication credentials
- Role-based permissions
- Profile information
- Referral tracking (for ambassadors)

### Events
- Event details and scheduling
- Registration management
- Organizer assignments
- Category and type classification

### Registrations
- Individual and team registrations
- Approval workflow
- Payment tracking
- Status management

### Tasks
- Task assignment and tracking
- Priority and deadline management
- Progress monitoring
- Collaboration features

### Notifications
- Multi-channel notifications
- Categorized messaging
- Read status tracking
- Actionable notifications

## 🎨 UI/UX Features

- **Responsive Design**: Works on all device sizes
- **Modern Interface**: Clean, professional design
- **Intuitive Navigation**: Easy-to-use menu system
- **Real-time Updates**: Live status updates
- **Interactive Elements**: Hover states, transitions
- **Accessibility**: WCAG compliant design
- **Dark Mode Support**: (Future enhancement)

## 🚀 Deployment

### Production Deployment

1. **Build the client**
   ```bash
   cd client
   npm run build
   ```

2. **Configure environment variables**
   - Set production database URL
   - Configure JWT secrets
   - Set up email credentials

3. **Deploy to hosting platform**
   - Backend: Heroku, AWS, DigitalOcean
   - Frontend: Netlify, Vercel, AWS S3

### Environment Variables
```env
NODE_ENV=production
MONGODB_URI=mongodb://your-production-db
JWT_SECRET=your-production-secret
EMAIL_HOST=smtp.gmail.com
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For support or questions:
- Create an issue in the repository
- Contact the development team
- Check the documentation

## 🔄 Future Enhancements

- [ ] Mobile app development
- [ ] Real-time chat system
- [ ] Advanced analytics dashboard
- [ ] Payment gateway integration
- [ ] Multi-language support
- [ ] Dark mode implementation
- [ ] API rate limiting per user
- [ ] Event live streaming
- [ ] Certificate generation
- [ ] Social media integration

---

**Built with ❤️ for the Tech Fest community**
