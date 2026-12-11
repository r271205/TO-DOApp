import React, { useRef } from 'react';
import { motion } from 'framer-motion';
import {
  FiMoon,
  FiSun,
  FiBell,
  FiDownload,
  FiUpload,
  FiTrash2,
  FiLogOut,
  FiShield,
  FiVolume2,
} from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Select from '../components/ui/Select';
import toast from 'react-hot-toast';
import api from '../services/api';

const Settings = () => {
  const { user, logout, updateUser } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const fileInputRef = useRef(null);

  const handleToggleSetting = async (setting) => {
    try {
      const currentSettings = user?.settings || {};
      const newSettings = {
        ...currentSettings,
        [setting]: !currentSettings[setting],
      };
      const res = await api.put('/api/auth/settings', newSettings);
      updateUser(res.data.user || { settings: res.data.settings || newSettings });
      toast.success('Setting updated');
    } catch (error) {
      toast.error('Failed to update setting');
    }
  };

  const handlePrivacyChange = async (field, value) => {
    try {
      const currentPrivacy = user?.settings?.privacy || {
        profileVisibility: 'public',
        activityVisibility: 'public',
        showOnLeaderboard: true,
      };
      const nextPrivacy = {
        ...currentPrivacy,
        [field]: value,
      };
      const res = await api.put('/api/auth/settings', { privacy: nextPrivacy });
      updateUser(res.data.user || { settings: res.data.settings });
      toast.success('Privacy preferences updated');
    } catch (_) {
      toast.error('Failed to update privacy settings');
    }
  };

  const handleExportData = () => {
    const data = {
      user: {
        name: user?.name,
        username: user?.username,
        email: user?.email,
        currentLevel: user?.currentLevel,
        totalXP: user?.totalXP,
        rank: user?.rank,
        currentStreak: user?.currentStreak,
        joinedDate: user?.joinedDate,
      },
      exportDate: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'taskquest-export.json';
    a.click();
    toast.success('Data exported successfully');
  };

  const handleImportData = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target.result);
        if (!data || typeof data !== 'object') {
          throw new Error('Invalid JSON data');
        }
        toast.success('Data validated and imported');
      } catch (error) {
        toast.error('Failed to import data');
      }
    };
    reader.readAsText(file);
  };

  const handleDeleteAccount = async () => {
    if (!window.confirm('Are you sure you want to delete your account? This action cannot be undone.')) {
      return;
    }
    try {
      await api.delete('/api/auth/account');
      toast.success('Account deleted');
      logout();
    } catch (error) {
      toast.error('Failed to delete account');
    }
  };

  const privacy = user?.settings?.privacy || {
    profileVisibility: 'public',
    activityVisibility: 'public',
    showOnLeaderboard: true,
  };

  const visibilityOptions = [
    { value: 'public', label: 'Public (All Players)' },
    { value: 'friends', label: 'Friends Only' },
    { value: 'private', label: 'Private (Only Me)' },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.35 }}
      className="space-y-6"
    >
      <h1 className="text-3xl font-extrabold">Settings</h1>

      {/* Appearance */}
      <Card className="space-y-4">
        <h2 className="text-lg font-bold">Appearance</h2>
        <div className="flex items-center justify-between p-4 bg-surface/70 rounded-xl">
          <div className="flex items-center gap-3">
            {isDark ? <FiMoon className="w-5 h-5 text-primary" /> : <FiSun className="w-5 h-5 text-warning" />}
            <div>
              <p className="font-medium">Dark Gaming Theme</p>
              <p className="text-xs text-text-muted">Toggle dark / light mode</p>
            </div>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className={`w-12 h-6 rounded-full transition-colors ${isDark ? 'bg-primary' : 'bg-gray-600'}`}
          >
            <div className={`w-5 h-5 bg-white rounded-full transition-transform ${isDark ? 'translate-x-6' : 'translate-x-0.5'}`} />
          </button>
        </div>
      </Card>

      {/* Privacy Controls */}
      <Card className="space-y-4">
        <h2 className="text-lg font-bold flex items-center gap-2">
          <FiShield className="text-secondary" /> Privacy & Competition Controls
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select
            label="Profile Visibility"
            options={visibilityOptions}
            value={privacy.profileVisibility || 'public'}
            onChange={(e) => handlePrivacyChange('profileVisibility', e.target.value)}
          />
          <Select
            label="Activity Feed Visibility"
            options={visibilityOptions}
            value={privacy.activityVisibility || 'public'}
            onChange={(e) => handlePrivacyChange('activityVisibility', e.target.value)}
          />
        </div>
        <div className="flex items-center justify-between p-4 bg-surface/70 rounded-xl">
          <div>
            <p className="font-medium">Appear on Global Leaderboard</p>
            <p className="text-xs text-text-muted">Control whether other players see your rank on public leaderboards</p>
          </div>
          <button
            type="button"
            onClick={() => handlePrivacyChange('showOnLeaderboard', !(privacy.showOnLeaderboard !== false))}
            className={`w-12 h-6 rounded-full transition-colors ${privacy.showOnLeaderboard !== false ? 'bg-primary' : 'bg-gray-600'}`}
          >
            <div
              className={`w-5 h-5 bg-white rounded-full transition-transform ${
                privacy.showOnLeaderboard !== false ? 'translate-x-6' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>
      </Card>

      {/* Notifications & Audio */}
      <Card className="space-y-3">
        <h2 className="text-lg font-bold">Notifications & Audio</h2>
        {[
          { key: 'notifications', icon: FiBell, title: 'In-App Notifications', desc: 'Receive badge, level-up, and friend alerts' },
          { key: 'reminders', icon: FiBell, title: 'Mission Reminders', desc: 'Deadline and scheduled mission reminders' },
          { key: 'soundEffects', icon: FiVolume2, title: 'Sound Effects', desc: 'Play audio cues when Focus Mode completes' },
        ].map((item) => (
          <div key={item.key} className="flex items-center justify-between p-4 bg-surface/70 rounded-xl">
            <div className="flex items-center gap-3">
              <item.icon className="w-5 h-5 text-secondary" />
              <div>
                <p className="font-medium">{item.title}</p>
                <p className="text-xs text-text-muted">{item.desc}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleToggleSetting(item.key)}
              className={`w-12 h-6 rounded-full transition-colors ${
                user?.settings?.[item.key] !== false ? 'bg-primary' : 'bg-gray-600'
              }`}
            >
              <div
                className={`w-5 h-5 bg-white rounded-full transition-transform ${
                  user?.settings?.[item.key] !== false ? 'translate-x-6' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>
        ))}
      </Card>

      {/* Data Management */}
      <Card className="space-y-3">
        <h2 className="text-lg font-bold">Data Management</h2>
        <div className="flex items-center justify-between p-4 bg-surface/70 rounded-xl">
          <div className="flex items-center gap-3">
            <FiDownload className="w-5 h-5 text-success" />
            <div>
              <p className="font-medium">Export Player Data</p>
              <p className="text-xs text-text-muted">Download your profile & stats as JSON</p>
            </div>
          </div>
          <Button variant="secondary" size="sm" onClick={handleExportData}>
            Export
          </Button>
        </div>
        <div className="flex items-center justify-between p-4 bg-surface/70 rounded-xl">
          <div className="flex items-center gap-3">
            <FiUpload className="w-5 h-5 text-primary" />
            <div>
              <p className="font-medium">Import Data</p>
              <p className="text-xs text-text-muted">Validate & import JSON backup</p>
            </div>
          </div>
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleImportData}
              className="hidden"
              id="import-file"
            />
            <Button variant="secondary" size="sm" onClick={() => fileInputRef.current?.click()}>
              Import
            </Button>
          </div>
        </div>
      </Card>

      {/* Danger Zone */}
      <Card className="space-y-3 border-danger/30">
        <h2 className="text-lg font-bold text-danger">Danger Zone</h2>
        <div className="flex items-center justify-between p-4 bg-danger/10 border border-danger/30 rounded-xl">
          <div className="flex items-center gap-3">
            <FiTrash2 className="w-5 h-5 text-danger" />
            <div>
              <p className="font-medium text-danger">Delete Account</p>
              <p className="text-xs text-text-muted">Permanently delete your account, missions, and XP history</p>
            </div>
          </div>
          <Button variant="danger" size="sm" onClick={handleDeleteAccount}>
            Delete
          </Button>
        </div>
      </Card>

      <Card>
        <Button variant="secondary" className="w-full" icon={FiLogOut} onClick={logout}>
          Logout
        </Button>
      </Card>
    </motion.div>
  );
};

export default Settings;
