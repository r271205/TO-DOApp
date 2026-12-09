const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('../models/User');
const Task = require('../models/Task');
const Badge = require('../models/Badge');

dotenv.config();

const seedDatabase = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Clear existing data
    await User.deleteMany({});
    await Task.deleteMany({});
    await Badge.deleteMany({});

    console.log('Cleared existing data');

    // Create badges
    const badges = [
      {
        name: 'First Task',
        description: 'Complete your first task',
        icon: '🥉',
        category: 'completion',
        requirement: 'first_task',
        requirementValue: 1,
        rarity: 'common',
        xpReward: 10,
      },
      {
        name: 'First Week',
        description: 'Maintain a 7-day streak',
        icon: '🥈',
        category: 'streak',
        requirement: 'streak_7',
        requirementValue: 7,
        rarity: 'rare',
        xpReward: 50,
      },
      {
        name: '10 Day Streak',
        description: 'Maintain a 10-day streak',
        icon: '🥇',
        category: 'streak',
        requirement: 'streak_10',
        requirementValue: 10,
        rarity: 'rare',
        xpReward: 75,
      },
      {
        name: '30 Day Streak',
        description: 'Maintain a 30-day streak',
        icon: '🔥',
        category: 'streak',
        requirement: 'streak_30',
        requirementValue: 30,
        rarity: 'epic',
        xpReward: 200,
      },
      {
        name: '100 Tasks',
        description: 'Complete 100 tasks',
        icon: '💎',
        category: 'completion',
        requirement: 'tasks_100',
        requirementValue: 100,
        rarity: 'epic',
        xpReward: 150,
      },
      {
        name: 'Speed Runner',
        description: 'Complete 10 tasks in one day',
        icon: '⚡',
        category: 'special',
        requirement: 'speed_runner',
        requirementValue: 10,
        rarity: 'rare',
        xpReward: 100,
      },
      {
        name: 'Perfect Week',
        description: 'Complete all tasks for a week',
        icon: '🎯',
        category: 'completion',
        requirement: 'perfect_week',
        requirementValue: 7,
        rarity: 'epic',
        xpReward: 150,
      },
      {
        name: 'Monthly Champion',
        description: 'Complete 100 tasks in a month',
        icon: '📅',
        category: 'completion',
        requirement: 'monthly_champion',
        requirementValue: 100,
        rarity: 'legendary',
        xpReward: 300,
      },
      {
        name: 'Productivity Master',
        description: 'Reach level 10',
        icon: '🚀',
        category: 'completion',
        requirement: 'level_10',
        requirementValue: 10,
        rarity: 'legendary',
        xpReward: 500,
      },
      {
        name: 'Legend',
        description: 'Reach level 25',
        icon: '👑',
        category: 'completion',
        requirement: 'level_25',
        requirementValue: 25,
        rarity: 'legendary',
        xpReward: 1000,
      },
      {
        name: 'Consistency King',
        description: 'Maintain a 100-day streak',
        icon: '🌟',
        category: 'streak',
        requirement: 'streak_100',
        requirementValue: 100,
        rarity: 'legendary',
        xpReward: 500,
      },
      {
        name: 'Study Hero',
        description: 'Complete 50 study tasks',
        icon: '📚',
        category: 'category',
        requirement: 'category_study',
        requirementValue: 50,
        rarity: 'rare',
        xpReward: 100,
      },
      {
        name: 'Coding Warrior',
        description: 'Complete 50 coding tasks',
        icon: '💻',
        category: 'category',
        requirement: 'category_coding',
        requirementValue: 50,
        rarity: 'rare',
        xpReward: 100,
      },
      {
        name: 'Fitness Freak',
        description: 'Complete 50 workout tasks',
        icon: '🏋',
        category: 'category',
        requirement: 'category_workout',
        requirementValue: 50,
        rarity: 'rare',
        xpReward: 100,
      },
      {
        name: 'Weekend Winner',
        description: 'Complete tasks on 10 weekends',
        icon: '🎉',
        category: 'special',
        requirement: 'weekend_winner',
        requirementValue: 10,
        rarity: 'rare',
        xpReward: 75,
      },
      {
        name: 'Night Owl',
        description: 'Complete 20 tasks after 10 PM',
        icon: '🏅',
        category: 'special',
        requirement: 'night_owl',
        requirementValue: 20,
        rarity: 'rare',
        xpReward: 75,
      },
      {
        name: 'Early Bird',
        description: 'Complete 20 tasks before 8 AM',
        icon: '☀',
        category: 'special',
        requirement: 'early_bird',
        requirementValue: 20,
        rarity: 'rare',
        xpReward: 75,
      },
      {
        name: 'One Year Streak',
        description: 'Maintain a 365-day streak',
        icon: '🏆',
        category: 'streak',
        requirement: 'streak_365',
        requirementValue: 365,
        rarity: 'legendary',
        xpReward: 2000,
      },
    ];

    await Badge.insertMany(badges);
    console.log('Created badges');

    // Create sample user
    const user = await User.create({
      name: 'Rajan',
      email: 'rajan@example.com',
      password: 'password123',
      bio: 'Productivity enthusiast',
      currentLevel: 5,
      currentXP: 75,
      totalXP: 475,
      currentStreak: 7,
      longestStreak: 14,
      productivityScore: 85,
    });

    console.log('Created sample user');

    // Create sample tasks
    const tasks = [];
    const categories = ['personal', 'work', 'study', 'health', 'fitness', 'coding', 'reading'];
    const priorities = ['low', 'medium', 'high', 'urgent'];

    for (let i = 0; i < 20; i++) {
      const date = new Date();
      date.setDate(date.getDate() - Math.floor(Math.random() * 30));

      const task = await Task.create({
        user: user._id,
        title: `Sample Task ${i + 1}`,
        description: `This is a sample task for demonstration purposes`,
        selectedDate: date,
        priority: priorities[Math.floor(Math.random() * priorities.length)],
        category: categories[Math.floor(Math.random() * categories.length)],
        checklist: [
          { text: 'Step 1', completed: Math.random() > 0.5 },
          { text: 'Step 2', completed: Math.random() > 0.5 },
          { text: 'Step 3', completed: Math.random() > 0.5 },
        ],
        tags: ['sample', 'demo'],
        estimatedTime: Math.floor(Math.random() * 60) + 15,
        status: Math.random() > 0.3 ? 'completed' : 'pending',
        notes: 'Some notes for this task',
      });

      if (task.status === 'completed') {
        task.completedAt = new Date();
        task.xpEarned = task.calculateXP();
        await task.save();
      }

      tasks.push(task);
    }

    console.log('Created sample tasks');

    // Assign some badges to user
    const firstBadge = await Badge.findOne({ name: 'First Task' });
    if (firstBadge) {
      user.badges.push(firstBadge._id);
    }

    await user.save();
    console.log('Assigned badges to user');

    console.log('Database seeded successfully!');
    console.log('Sample user credentials:');
    console.log('Email: rajan@example.com');
    console.log('Password: password123');

    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
};

seedDatabase();
