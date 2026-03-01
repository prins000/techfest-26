# Tech Fest Management System - Client

A modern, responsive frontend application for managing tech festivals with role-based dashboards and comprehensive event management features.

## Features

- **Role-Based Dashboards**: Customized interfaces for all user roles
- **Event Management**: Browse, register, and manage events
- **Registration System**: Individual and team registration with approval tracking
- **Task Management**: View and update assigned tasks
- **Real-time Notifications**: Stay updated with important announcements
- **Responsive Design**: Works seamlessly on desktop and mobile devices
- **Modern UI**: Built with Tailwind CSS and React Icons

## Tech Stack

- **React 18** - UI framework
- **Vite** - Build tool and development server
- **React Router** - Client-side routing
- **Tailwind CSS** - Utility-first CSS framework
- **Axios** - HTTP client for API requests
- **React Hook Form** - Form handling with validation
- **Zod** - Schema validation
- **React Hot Toast** - Notification system
- **Lucide React** - Icon library
- **Recharts** - Data visualization

## Getting Started

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn

### Installation

1. Clone the repository
2. Navigate to the client directory
3. Install dependencies:
   ```bash
   npm install
   ```

### Environment Configuration

The client is configured to work with the server running on `http://localhost:5000`. If your server is running on a different port or URL, update the proxy configuration in `vite.config.js`.

### Running the Application

```bash
# Development mode
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

The application will start on `http://localhost:5173`

## Project Structure

```
client/
├── public/                 # Static assets
├── src/
│   ├── components/         # Reusable components
│   │   ├── Layout/        # Layout components
│   │   │   ├── Layout.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   ├── Header.jsx
│   │   │   └── MobileMenu.jsx
│   │   └── UI/            # Common UI components
│   ├── contexts/          # React contexts
│   │   └── AuthContext.jsx
│   ├── pages/             # Page components
│   │   ├── Auth/          # Authentication pages
│   │   ├── Dashboard/     # Role-based dashboards
│   │   ├── Events/        # Event management
│   │   ├── Registrations/ # Registration management
│   │   ├── Tasks/         # Task management
│   │   ├── Profile/       # User profile
│   │   ├── Reports/       # Reports and analytics
│   │   └── Notifications/ # Notification center
│   ├── hooks/             # Custom React hooks
│   ├── services/          # API services
│   ├── utils/             # Utility functions
│   ├── styles/            # Global styles
│   ├── App.jsx            # Main app component
│   ├── main.jsx           # App entry point
│   └── index.css          # Global styles
├── package.json
├── vite.config.js
├── tailwind.config.js
└── postcss.config.js
```

## User Roles and Access

### Super Admin
- Full system access
- User management
- System-wide reports
- Create/delete admins

### Admin
- Event management
- Registration approvals
- Task assignment
- View reports

### Faculty Coordinator
- View assigned events
- Approve registrations
- Monitor progress

### Club Coordinator
- Manage club events
- Volunteer management
- View registrations

### Team Lead
- Manage team members
- View assigned tasks
- Update task status

### Volunteer
- View assigned tasks
- Update task progress
- View notifications

### Campus Ambassador
- Unique referral code
- Track referrals
- View registration stats

## Key Features

### Authentication System
- Secure login/logout
- Role-based access control
- Password management
- Profile updates

### Dashboard System
- Role-specific dashboards
- Real-time statistics
- Quick actions
- Recent activity feeds

### Event Management
- Event browsing and filtering
- Detailed event information
- Registration management
- Event schedules

### Task Management
- Task assignment and tracking
- Status updates
- Deadline management
- Progress monitoring

### Notification System
- Real-time notifications
- Email alerts
- In-app messaging
- Announcement system

## Responsive Design

The application is fully responsive and works on:
- Desktop (1200px+)
- Tablet (768px - 1199px)
- Mobile (320px - 767px)

## Development Guidelines

### Component Structure
- Use functional components with hooks
- Follow React best practices
- Implement proper error boundaries
- Use TypeScript for type safety (optional)

### Styling
- Use Tailwind CSS utility classes
- Follow consistent naming conventions
- Implement responsive design principles
- Use semantic HTML

### State Management
- Use React Context for global state
- Implement proper error handling
- Use custom hooks for complex logic
- Optimize re-renders

## Performance Optimization

- Code splitting with React.lazy
- Image optimization
- Bundle size optimization
- Caching strategies

## Browser Support

The application supports all modern browsers:
- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## Contributing

1. Follow the existing code style
2. Write meaningful commit messages
3. Add tests for new features
4. Update documentation as needed

## License

This project is licensed under the MIT License.
