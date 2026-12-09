import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FiUser, FiMail, FiCalendar, FiAward, FiTrendingUp, FiEdit2, FiCamera } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Modal from '../components/ui/Modal';
import CircularProgress from '../components/ui/CircularProgress';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const Profile = () => {
  const { user, updateUser } = useAuth();
  const [showEditModal, setShowEditModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: user?.name || '',
    bio: user?.bio || '',
    avatar: user?.avatar || '',
  });

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        bio: user.bio || '',
        avatar: user.avatar || '',
      });
    }
  }, [user, showEditModal]);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.put('/api/auth/profile', formData);
      updateUser(formData);
      toast.success('Profile updated successfully');
      setShowEditModal(false);
    } catch (error) {
      toast.error('Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="space-y-6"
    >
      <h1 className="text-3xl font-bold">Profile</h1>

      {/* Profile Card */}
      <Card className="space-y-6">
        <div className="flex flex-col sm:flex-row items-center gap-6">
          <div className="relative">
            <div className="w-32 h-32 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-4xl font-bold">
              {user?.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.name}
                  className="w-full h-full rounded-full object-cover"
                />
              ) : (
                user?.name?.charAt(0) || 'U'
              )}
            </div>
            <button
              type="button"
              onClick={() => setShowEditModal(true)}
              className="absolute bottom-0 right-0 p-2 bg-card rounded-full border border-white/10 hover:bg-white/10 transition-colors"
            >
              <FiCamera className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 text-center sm:text-left">
            <h2 className="text-2xl font-bold">{user?.name}</h2>
            <p className="text-gray-400 flex items-center justify-center sm:justify-start gap-2 mt-1">
              <FiMail className="w-4 h-4" />
              {user?.email}
            </p>
            {user?.bio && (
              <p className="text-gray-300 mt-2">{user.bio}</p>
            )}
            <div className="flex flex-wrap gap-2 mt-3 justify-center sm:justify-start">
              <Badge variant="default">Level {user?.currentLevel}</Badge>
              <Badge variant="secondary">🔥 {user?.currentStreak} day streak</Badge>
            </div>
          </div>
          <Button icon={FiEdit2} onClick={() => setShowEditModal(true)}>
            Edit Profile
          </Button>
        </div>
      </Card>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="text-center space-y-2">
          <FiUser className="w-8 h-8 mx-auto text-primary" />
          <p className="text-3xl font-bold">{user?.currentLevel}</p>
          <p className="text-gray-400 text-sm">Current Level</p>
        </Card>
        <Card className="text-center space-y-2">
          <FiAward className="w-8 h-8 mx-auto text-accent" />
          <p className="text-3xl font-bold">{user?.totalXP}</p>
          <p className="text-gray-400 text-sm">Total XP</p>
        </Card>
        <Card className="text-center space-y-2">
          <FiTrendingUp className="w-8 h-8 mx-auto text-success" />
          <p className="text-3xl font-bold">{user?.longestStreak}</p>
          <p className="text-gray-400 text-sm">Longest Streak</p>
        </Card>
        <Card className="text-center space-y-2">
          <FiCalendar className="w-8 h-8 mx-auto text-secondary" />
          <p className="text-3xl font-bold">{user?.productivityScore}%</p>
          <p className="text-gray-400 text-sm">Productivity Score</p>
        </Card>
      </div>

      {/* XP Progress */}
      <Card className="space-y-4">
        <h2 className="text-xl font-bold">Level Progress</h2>
        <div className="flex items-center gap-6">
          <CircularProgress
            value={user?.currentXP || 0}
            max={user?.currentLevel * 100 || 100}
            size={150}
            color="#6366F1"
          >
            <div className="text-center">
              <p className="text-2xl font-bold">{user?.currentXP || 0}</p>
              <p className="text-xs text-gray-400">XP</p>
            </div>
          </CircularProgress>
          <div className="flex-1 space-y-2">
            <div className="flex justify-between">
              <span className="text-gray-400">Current Level</span>
              <span className="font-bold">{user?.currentLevel}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">XP to Next Level</span>
              <span className="font-bold">
                {(user?.currentLevel * 100 || 100) - (user?.currentXP || 0)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Total XP Earned</span>
              <span className="font-bold">{user?.totalXP}</span>
            </div>
          </div>
        </div>
      </Card>

      {/* Account Info */}
      <Card className="space-y-4">
        <h2 className="text-xl font-bold">Account Information</h2>
        <div className="space-y-3">
          <div className="flex justify-between py-2 border-b border-white/10">
            <span className="text-gray-400">Member Since</span>
            <span className="font-medium">
              {user?.joinedDate ? format(new Date(user.joinedDate), 'MMMM d, yyyy') : 'N/A'}
            </span>
          </div>
          <div className="flex justify-between py-2 border-b border-white/10">
            <span className="text-gray-400">Email</span>
            <span className="font-medium">{user?.email}</span>
          </div>
          <div className="flex justify-between py-2">
            <span className="text-gray-400">Account Type</span>
            <Badge variant="success">Free</Badge>
          </div>
        </div>
      </Card>

      <Modal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        title="Edit Profile"
      >
        <form onSubmit={handleUpdateProfile} className="space-y-4">
          <Input
            label="Name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
          />
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Bio</label>
            <textarea
              value={formData.bio}
              onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
              rows={3}
              className="w-full px-4 py-2.5 bg-card border border-white/10 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all duration-200"
              placeholder="Tell us about yourself..."
            />
          </div>
          <Input
            label="Avatar URL"
            value={formData.avatar}
            onChange={(e) => setFormData({ ...formData, avatar: e.target.value })}
            placeholder="https://example.com/avatar.jpg"
          />
          <div className="flex gap-3 pt-4">
            <Button type="submit" className="flex-1" loading={loading}>
              Save Changes
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setShowEditModal(false)}
            >
              Cancel
            </Button>
          </div>
        </form>
      </Modal>
    </motion.div>
  );
};

export default Profile;
