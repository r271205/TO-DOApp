# 🚀 Gamified TODO & Productivity Application

A modern, production-ready productivity application with gamification features, built with React, Node.js, Express, and MongoDB.

## ✨ Features

### 🎯 Core Features
- **Task Management**: Create, edit, delete, and organize tasks with rich metadata
- **Calendar View**: Interactive calendar with task indicators and completion tracking
- **Smart Search**: Search tasks by title, description, tags, category, and priority
- **Advanced Filtering**: Filter by status, priority, and category
- **Checklists**: Add unlimited checklist items to any task
- **Categories**: Custom categories (Personal, Work, Study, Health, Fitness, Coding, Reading, etc.)
- **Priorities**: Low, Medium, High, and Urgent with color-coded badges
- **Tags**: Organize tasks with custom tags
- **Time Tracking**: Set start/end times and estimated duration
- **Reminders**: Set reminder times for tasks
- **Recurring Tasks**: Daily, weekly, monthly, or custom repeat options
- **Notes**: Rich text notes for each task

### 🎮 Gamification
- **XP System**: Earn XP for completing tasks based on priority
  - Low Priority: +5 XP
  - Medium Priority: +10 XP
  - High Priority: +20 XP
  - Urgent: +30 XP
- **Level Up**: Level up every 100 XP
- **Streak System**: Track daily completion streaks
- **Achievement Badges**: Unlock 18 unique badges
  - Common, Rare, Epic, and Legendary rarities
  - Animated badge collection page
- **Daily Challenges**: Complete daily challenges for bonus XP
- **Productivity Score**: Calculate overall productivity (0-100)
- **Motivational Quotes**: Random motivational messages

### 📊 Analytics & Statistics
- **Daily Analytics**: Task completion and XP for the day
- **Weekly Analytics**: Weekly progress with daily breakdown
- **Monthly Analytics**: Category and priority distribution
- **Yearly Analytics**: Monthly trends and yearly overview
- **Contribution Heatmap**: GitHub-style contribution graph
- **Interactive Charts**: Bar, Pie, Area, and Radar charts using Recharts
- **Productivity Metrics**: Completion rates, streaks, and performance scores

### 🧠 Focus Mode
- **Pomodoro Timer**: 25/5/15 minute intervals
- **Session Tracking**: Track completed focus sessions
- **Audio Notifications**: Sound alerts when timer ends
- **Focus Tips**: Productivity tips and best practices

### 👤 User Profile
- **Profile Management**: Edit name, bio, and avatar
- **Stats Dashboard**: Level, XP, streaks, and productivity score
- **Achievement Showcase**: Display earned badges
- **Account Info**: Join date and account details

### ⚙️ Settings
- **Dark/Light Mode**: Toggle between themes
- **Notification Settings**: Enable/disable push notifications
- **Reminder Settings**: Configure task reminders
- **Data Export**: Export data as JSON
- **Data Import**: Import data from JSON
- **Account Management**: Delete account option

## 🛠 Tech Stack

### Frontend
- **React.js** - UI framework
- **React Router DOM** - Client-side routing
- **Tailwind CSS** - Styling
- **Framer Motion** - Animations
- **React Icons** - Icon library
- **Recharts** - Data visualization
- **React Calendar** - Calendar component
- **React Hot Toast** - Toast notifications
- **React Hook Form** - Form management
- **Canvas Confetti** - Celebration effects
- **Axios** - HTTP client
- **date-fns** - Date utilities

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM
- **JWT** - Authentication
- **bcryptjs** - Password hashing
- **cors** - CORS middleware
- **multer** - File uploads
- **nodemailer** - Email sending

## 📁 Project Structure

```
ToDoListApp/
├── backend/
│   ├── config/
│   │   └── db.js                 # Database configuration
│   ├── controllers/
│   │   ├── authController.js     # Authentication logic
│   │   ├── taskController.js     # Task CRUD operations
│   │   ├── analyticsController.js # Analytics logic
│   │   ├── badgeController.js    # Badge management
│   │   ├── notificationController.js # Notifications
│   │   ├── activityController.js # Activity tracking
│   │   └── challengeController.js # Daily challenges
│   ├── middleware/
│   │   ├── auth.js              # JWT authentication
│   │   └── errorHandler.js      # Error handling
│   ├── models/
│   │   ├── User.js              # User model
│   │   ├── Task.js              # Task model
│   │   ├── Badge.js             # Badge model
│   │   ├── Notification.js      # Notification model
│   │   └── Activity.js          # Activity model
│   ├── routes/
│   │   ├── auth.js              # Auth routes
│   │   ├── tasks.js             # Task routes
│   │   ├── analytics.js         # Analytics routes
│   │   ├── badges.js            # Badge routes
│   │   ├── notifications.js     # Notification routes
│   │   ├── activities.js        # Activity routes
│   │   └── challenges.js        # Challenge routes
│   ├── utils/
│   │   └── seed.js              # Database seeding
│   ├── .env.example             # Environment variables template
│   ├── package.json             # Backend dependencies
│   └── server.js                # Server entry point
├── frontend/
│   ├── public/
│   │   └── index.html           # HTML template
│   ├── src/
│   │   ├── components/
│   │   │   ├── ui/              # Reusable UI components
│   │   │   │   ├── Button.js
│   │   │   │   ├── Card.js
│   │   │   │   ├── Input.js
│   │   │   │   ├── Modal.js
│   │   │   │   ├── Select.js
│   │   │   │   ├── ProgressBar.js
│   │   │   │   ├── Badge.js
│   │   │   │   ├── LoadingSkeleton.js
│   │   │   │   └── CircularProgress.js
│   │   │   ├── Layout.js        # Main layout
│   │   │   ├── ProtectedRoute.js # Route protection
│   │   │   └── TaskForm.js      # Task creation/edit form
│   │   ├── context/
│   │   │   └── AuthContext.js   # Authentication context
│   │   ├── pages/
│   │   │   ├── Login.js         # Login page
│   │   │   ├── Register.js      # Registration page
│   │   │   ├── Dashboard.js     # Main dashboard
│   │   │   ├── Calendar.js      # Calendar view
│   │   │   ├── Tasks.js         # Task management
│   │   │   ├── Statistics.js    # Analytics page
│   │   │   ├── Badges.js        # Badge collection
│   │   │   ├── Profile.js       # User profile
│   │   │   ├── Settings.js      # Settings page
│   │   │   └── FocusMode.js    # Pomodoro timer
│   │   ├── services/
│   │   │   ├── api.js           # Axios instance
│   │   │   ├── taskService.js   # Task API calls
│   │   │   ├── analyticsService.js # Analytics API
│   │   │   ├── badgeService.js  # Badge API
│   │   │   ├── notificationService.js # Notification API
│   │   │   └── challengeService.js # Challenge API
│   │   ├── App.js               # Main app component
│   │   ├── index.css            # Global styles
│   │   └── index.js             # Entry point
│   ├── .env                     # Environment variables
│   ├── package.json             # Frontend dependencies
│   ├── tailwind.config.js       # Tailwind configuration
│   └── postcss.config.js        # PostCSS configuration
└── README.md                    # This file
```

## 🚀 Installation

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (v4.4 or higher) - or use MongoDB Atlas for cloud deployment
- npm or yarn

### Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create environment file:
```bash
cp .env.example .env
```

4. Configure environment variables in `.env`:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/productivity-app
JWT_SECRET=your_jwt_secret_key_here
JWT_EXPIRE=7d
NODE_ENV=development
```

5. Start MongoDB server (if not running):
```bash
mongod
```

6. Seed the database with sample data:
```bash
npm run seed
```

7. Start the backend server:
```bash
npm run dev
```

The backend will run on `http://localhost:5000`

### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Configure environment variables in `.env`:
```env
REACT_APP_API_URL=http://localhost:5000
```

4. Start the frontend development server:
```bash
npm start
```

The frontend will run on `http://localhost:3000`

## 🎨 Theme Configuration

The application uses a modern dark theme with the following color scheme:

- **Primary**: #6366F1 (Indigo)
- **Secondary**: #8B5CF6 (Purple)
- **Accent**: #06B6D4 (Cyan)
- **Success**: #10B981 (Green)
- **Danger**: #EF4444 (Red)
- **Background**: #0F172A (Dark Slate)
- **Card**: #1E293B (Slate)

## 🔐 Authentication

The application uses JWT (JSON Web Tokens) for authentication:

- **Register**: Create a new account with name, email, and password
- **Login**: Authenticate with email and password
- **Protected Routes**: All dashboard routes require authentication
- **Token Storage**: JWT stored in localStorage
- **Token Expiration**: 7 days by default

## 📱 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/profile` - Update profile
- `PUT /api/auth/settings` - Update settings

### Tasks
- `GET /api/tasks` - Get all tasks (with filters)
- `GET /api/tasks/:id` - Get single task
- `POST /api/tasks` - Create task
- `PUT /api/tasks/:id` - Update task
- `DELETE /api/tasks/:id` - Delete task
- `PUT /api/tasks/:id/complete` - Complete task
- `PUT /api/tasks/:id/incomplete` - Mark incomplete
- `GET /api/tasks/calendar` - Get calendar data

### Analytics
- `GET /api/analytics/daily` - Daily analytics
- `GET /api/analytics/weekly` - Weekly analytics
- `GET /api/analytics/monthly` - Monthly analytics
- `GET /api/analytics/yearly` - Yearly analytics
- `GET /api/analytics/heatmap` - Contribution heatmap
- `GET /api/analytics/productivity-score` - Productivity score
- `GET /api/analytics/stats` - All statistics

### Badges
- `GET /api/badges` - Get all badges
- `GET /api/badges/user` - Get user badges
- `POST /api/badges/initialize` - Initialize badges

### Notifications
- `GET /api/notifications` - Get notifications
- `PUT /api/notifications/:id/read` - Mark as read
- `PUT /api/notifications/read-all` - Mark all as read
- `DELETE /api/notifications/:id` - Delete notification

### Challenges
- `GET /api/challenges/daily` - Get daily challenge
- `POST /api/challenges/complete` - Complete challenge

## 🧪 Sample User Credentials

After running the seed script, you can use these credentials to login:

- **Email**: rajan@example.com
- **Password**: password123

## 🎯 Usage Guide

### Creating a Task
1. Navigate to the Tasks page or click "Quick Add Task" on Dashboard
2. Fill in the task details (title, description, priority, category, etc.)
3. Add checklist items if needed
4. Add tags for organization
5. Set date, time, and reminder if desired
6. Click "Create Task"

### Completing a Task
1. Go to the Tasks page
2. Click the checkbox next to a task
3. Watch the confetti celebration!
4. Earn XP based on task priority

### Using the Calendar
1. Navigate to the Calendar page
2. Click on any date to view tasks for that day
3. Dates show colored indicators based on completion
4. Green = completed, Yellow = pending, Red = overdue

### Viewing Statistics
1. Go to the Statistics page
2. Switch between Daily, Weekly, Monthly, and Yearly views
3. View interactive charts and graphs
4. Check the contribution heatmap

### Earning Badges
1. Complete tasks consistently
2. Maintain streaks
3. Complete daily challenges
4. Reach level milestones
5. Check the Badges page to view your collection

### Using Focus Mode
1. Navigate to Focus Mode
2. Choose between Focus (25 min), Short Break (5 min), or Long Break (15 min)
3. Click Start to begin the timer
4. Stay focused until the timer ends
5. Track your completed sessions

## 🔧 Development

### Running in Development Mode

Backend:
```bash
cd backend
npm run dev
```

Frontend:
```bash
cd frontend
npm start
```

### Building for Production

Frontend:
```bash
cd frontend
npm run build
```

This creates an optimized production build in the `build/` directory.

## 🌐 Vercel Deployment

### Prerequisites for Vercel Deployment
- Vercel account (free tier works)
- MongoDB Atlas account (free tier available)
- GitHub repository with your code

### Step 1: Set up MongoDB Atlas
1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create a free account and cluster
3. Create a database user with read/write permissions
4. Whitelist IP addresses (use 0.0.0.0/0 for Vercel)
5. Get your connection string (format: `mongodb+srv://username:password@cluster.mongodb.net/database`)

### Step 2: Configure Environment Variables in Vercel
1. Push your code to GitHub
2. Import your repository in Vercel
3. Add these environment variables in Vercel dashboard:
   - `MONGODB_URI`: Your MongoDB Atlas connection string
   - `JWT_SECRET`: A secure random string for JWT signing
   - `NODE_ENV`: `production`

### Step 3: Deploy
1. Click "Deploy" in Vercel
2. Vercel will automatically build and deploy both frontend and backend
3. Your app will be available at `https://your-project.vercel.app`

### Vercel Configuration
The project includes `vercel.json` for proper deployment:
- Backend runs as a serverless function
- Frontend is built as a static site
- API routes are proxied to the backend
- Environment variables are configured

### Troubleshooting Vercel Deployment
- **MongoDB Connection**: Ensure your IP is whitelisted in MongoDB Atlas
- **Build Errors**: Check that all dependencies are in package.json
- **API Routes**: Verify the routes in vercel.json match your backend routes
- **Environment Variables**: Make sure all required env vars are set in Vercel

## 📝 Environment Variables

### Backend (.env)
- `PORT` - Server port (default: 5000)
- `MONGODB_URI` - MongoDB connection string
- `JWT_SECRET` - Secret key for JWT signing
- `JWT_EXPIRE` - JWT expiration time (default: 7d)
- `NODE_ENV` - Environment (development/production)

### Frontend (.env)
- `REACT_APP_API_URL` - Backend API URL

## 🐛 Troubleshooting

### MongoDB Connection Issues
- Ensure MongoDB is running: `mongod`
- Check your MONGODB_URI in .env
- Verify MongoDB is accessible on the specified port

### CORS Errors
- Ensure REACT_APP_API_URL matches backend URL
- Check CORS configuration in backend

### Authentication Issues
- Clear browser localStorage
- Verify JWT_SECRET is set in backend .env
- Check token expiration in JWT_EXPIRE

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License.

## 🙏 Acknowledgments

- Inspired by Notion, Todoist, TickTick, and Duolingo
- Built with modern web technologies
- Designed for productivity and motivation

## 📞 Support

For issues and questions, please open an issue on the repository.

---

**Built with ❤️ for productivity enthusiasts**
