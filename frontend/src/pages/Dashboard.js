import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FiCalendar, FiClock, FiTrendingUp, FiAward, FiTarget, FiPlus, FiCheckCircle, FiAlertCircle } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import { analyticsService } from '../services/analyticsService';
import { challengeService } from '../services/challengeService';
import { taskService } from '../services/taskService';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import ProgressBar from '../components/ui/ProgressBar';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import TaskForm from '../components/TaskForm';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const Dashboard = () => {
  const { user, updateUser } = useAuth();
  const [stats, setStats] = useState(null);
  const [challenge, setChallenge] = useState(null);
  const [todayTasks, setTodayTasks] = useState([]);
  const [weeklyData, setWeeklyData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);

  const motivationalQuotes = [
    "You're doing amazing! Keep it up! 🌟",
    "Small steps lead to big changes! 🚀",
    "Every task completed is a win! 🎉",
    "Your future self will thank you! 💪",
    "Consistency is key to success! 🔑",
    "You've got this! Believe in yourself! ⭐",
  ];

  const [quote] = useState(motivationalQuotes[Math.floor(Math.random() * motivationalQuotes.length)]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [statsRes, challengeRes, tasksRes, weeklyRes] = await Promise.all([
        analyticsService.getAllStats(),
        challengeService.getDailyChallenge(),
        taskService.getTasks({ date: format(new Date(), 'yyyy-MM-dd') }),
        analyticsService.getWeeklyAnalytics(),
      ]);
      setStats(statsRes.data.stats);
      setChallenge(challengeRes.data.challenge);
      setTodayTasks(tasksRes.data.tasks);
      setWeeklyData(weeklyRes.data.analytics?.dailyData || []);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const completeChallenge = async () => {
    try {
      const res = await challengeService.completeChallenge({ challengeId: challenge.id });
      if (res.data.user) {
        updateUser(res.data.user);
      }
      toast.success('Challenge completed! +XP earned');
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to complete challenge');
    }
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="h-40 bg-card rounded-xl animate-pulse" />
        ))}
      </div>
    );
  }

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 18) return 'Good Afternoon';
    return 'Good Evening';
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">
            {getGreeting()}, {user?.name?.split(' ')[0]} 👋
          </h1>
          <p className="text-gray-400 mt-1">
            {format(new Date(), 'EEEE, MMMM d, yyyy')}
          </p>
        </div>
        <Button icon={FiPlus} onClick={() => setIsTaskModalOpen(true)}>
          Quick Add Task
        </Button>
      </div>

      {/* Motivational Quote */}
      <Card className="bg-gradient-to-r from-primary/20 to-secondary/20 border-primary/30">
        <p className="text-lg font-medium text-center">{quote}</p>
      </Card>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-gray-400 text-sm">Today's Tasks</span>
            <FiCalendar className="w-5 h-5 text-primary" />
          </div>
          <p className="text-3xl font-bold">{stats?.todayCompleted || 0}</p>
          <p className="text-sm text-gray-400">
            {stats?.todayPending || 0} pending
          </p>
        </Card>

        <Card className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-gray-400 text-sm">Current Streak</span>
            <FiTrendingUp className="w-5 h-5 text-orange-500" />
          </div>
          <p className="text-3xl font-bold">{stats?.currentStreak || 0}</p>
          <p className="text-sm text-gray-400">
            Best: {stats?.longestStreak || 0}
          </p>
        </Card>

        <Card className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-gray-400 text-sm">Level</span>
            <FiAward className="w-5 h-5 text-accent" />
          </div>
          <p className="text-3xl font-bold">{stats?.currentLevel || 1}</p>
          <ProgressBar value={stats?.currentXP || 0} max={stats?.currentLevel * 100 || 100} size="sm" />
        </Card>

        <Card className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-gray-400 text-sm">Productivity</span>
            <FiTarget className="w-5 h-5 text-success" />
          </div>
          <p className="text-3xl font-bold">{stats?.productivityScore || 0}%</p>
          <p className="text-sm text-gray-400">Overall score</p>
        </Card>
      </div>

      {/* Daily Challenge & Today's Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Challenge */}
        <Card className="space-y-4">
          <div className="flex items-center gap-2">
            <FiTarget className="w-6 h-6 text-accent" />
            <h2 className="text-xl font-bold">Daily Challenge</h2>
          </div>
          {challenge && (
            <div className="space-y-4">
              <div>
                <h3 className="font-semibold text-lg">{challenge.title}</h3>
                <p className="text-gray-400 text-sm">{challenge.description}</p>
              </div>
              <ProgressBar value={challenge.progress} max={challenge.target} showLabel />
              <div className="flex items-center justify-between">
                <Badge variant="info">+{challenge.xpReward} XP</Badge>
                {!challenge.completed && (
                  <Button size="sm" onClick={completeChallenge}>
                    Complete
                  </Button>
                )}
                {challenge.completed && (
                  <Badge variant="success">Completed!</Badge>
                )}
              </div>
            </div>
          )}
        </Card>

        {/* Today's Tasks */}
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FiClock className="w-6 h-6 text-primary" />
              <h2 className="text-xl font-bold">Today's Tasks</h2>
            </div>
            <Badge variant="default">{todayTasks.length} total</Badge>
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {todayTasks.length === 0 ? (
              <p className="text-gray-400 text-center py-8">No tasks for today</p>
            ) : (
              todayTasks.slice(0, 5).map((task) => (
                <div
                  key={task._id}
                  className="flex items-center gap-3 p-3 bg-card/50 rounded-lg hover:bg-card transition-colors"
                >
                  {task.status === 'completed' ? (
                    <FiCheckCircle className="w-5 h-5 text-success flex-shrink-0" />
                  ) : (
                    <FiAlertCircle className="w-5 h-5 text-warning flex-shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{task.title}</p>
                    <p className="text-sm text-gray-400">{task.category}</p>
                  </div>
                  <Badge
                    variant={
                      task.priority === 'urgent'
                        ? 'danger'
                        : task.priority === 'high'
                        ? 'warning'
                        : 'default'
                    }
                    size="sm"
                  >
                    {task.priority}
                  </Badge>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      {/* Weekly Progress */}
      <Card className="space-y-4">
        <h2 className="text-xl font-bold">Weekly Progress</h2>
        <div className="grid grid-cols-7 gap-2">
          {weeklyData.map((day) => {
            const label = format(new Date(`${day.date}T00:00:00`), 'EEE');
            const percentage = day.total > 0 ? Math.min(Math.round((day.completed / day.total) * 100), 100) : 0;
            return (
              <div key={day.date} className="text-center space-y-2">
                <p className="text-xs text-gray-400">{label}</p>
                <div className="h-20 bg-card rounded-lg relative overflow-hidden">
                  <div
                    className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-primary to-secondary transition-all duration-500"
                    style={{ height: `${percentage}%` }}
                  />
                </div>
                <p className="text-xs font-medium">{day.completed}/{day.total}</p>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Task Modal */}
      <Modal
        isOpen={isTaskModalOpen}
        onClose={() => setIsTaskModalOpen(false)}
        title="Quick Add Task"
        size="lg"
      >
        <TaskForm
          selectedDate={format(new Date(), 'yyyy-MM-dd')}
          onSuccess={() => {
            setIsTaskModalOpen(false);
            fetchData();
            toast.success('Task created successfully');
          }}
          onCancel={() => setIsTaskModalOpen(false)}
        />
      </Modal>
    </motion.div>
  );
};

export default Dashboard;
