import React, { useRef } from 'react';
import { motion } from 'framer-motion';
import { FiMoon, FiSun, FiBell, FiDownload, FiUpload, FiTrash2, FiLogOut } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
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
      await api.put('/api/auth/settings', newSettings);
      updateUser({ settings: newSettings });
      toast.success('Setting updated');
    } catch (error) {
      toast.error('Failed to update setting');
    }
  };

  const handleExportData = () => {
    const data = {
      user: {
        name: user.name,
        email: user.email,
        currentLevel: user.currentLevel,
        totalXP: user.totalXP,
        currentStreak: user.currentStreak,
        joinedDate: user.joinedDate,
      },
      exportDate: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'productivity-app-export.json';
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
        toast.success('Data imported successfully');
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

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="space-y-6"
    >
      <h1 className="text-3xl font-bold">Settings</h1>

      {/* Appearance */}
      <Card className="space-y-4">
        <h2 className="text-xl font-bold">Appearance</h2>
        <div className="space-y-3">
          <div className="flex items-center justify-between p-4 bg-card/50 rounded-lg">
            <div className="flex items-center gap-3">
              {isDark ? (
                <FiMoon className="w-5 h-5 text-primary" />
              ) : (
                <FiSun className="w-5 h-5 text-yellow-500" />
              )}
              <div>
                <p className="font-medium">Dark Mode</p>
                <p className="text-sm text-gray-400">Toggle dark/light theme</p>
              </div>
            </div>
            <button
              onClick={toggleTheme}
              className={`w-12 h-6 rounded-full transition-colors ${
                isDark ? 'bg-primary' : 'bg-gray-600'
              }`}
            >
              <div
                className={`w-5 h-5 bg-white rounded-full transition-transform ${
                  isDark ? 'translate-x-6' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>
        </div>
      </Card>

      {/* Notifications */}
      <Card className="space-y-4">
        <h2 className="text-xl font-bold">Notifications</h2>
        <div className="space-y-3">
          <div className="flex items-center justify-between p-4 bg-card/50 rounded-lg">
            <div className="flex items-center gap-3">
              <FiBell className="w-5 h-5 text-accent" />
              <div>
                <p className="font-medium">Push Notifications</p>
                <p className="text-sm text-gray-400">Receive task reminders</p>
              </div>
            </div>
            <button
              onClick={() => handleToggleSetting('notifications')}
              className={`w-12 h-6 rounded-full transition-colors ${
                user?.settings?.notifications ? 'bg-primary' : 'bg-gray-600'
              }`}
            >
              <div
                className={`w-5 h-5 bg-white rounded-full transition-transform ${
                  user?.settings?.notifications ? 'translate-x-6' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>
          <div className="flex items-center justify-between p-4 bg-card/50 rounded-lg">
            <div className="flex items-center gap-3">
              <FiBell className="w-5 h-5 text-secondary" />
              <div>
                <p className="font-medium">Reminders</p>
                <p className="text-sm text-gray-400">Task deadline reminders</p>
              </div>
            </div>
            <button
              onClick={() => handleToggleSetting('reminders')}
              className={`w-12 h-6 rounded-full transition-colors ${
                user?.settings?.reminders ? 'bg-primary' : 'bg-gray-600'
              }`}
            >
              <div
                className={`w-5 h-5 bg-white rounded-full transition-transform ${
                  user?.settings?.reminders ? 'translate-x-6' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>
        </div>
      </Card>

      {/* Data Management */}
      <Card className="space-y-4">
        <h2 className="text-xl font-bold">Data Management</h2>
        <div className="space-y-3">
          <div className="flex items-center justify-between p-4 bg-card/50 rounded-lg">
            <div className="flex items-center gap-3">
              <FiDownload className="w-5 h-5 text-success" />
              <div>
                <p className="font-medium">Export Data</p>
                <p className="text-sm text-gray-400">Download your data as JSON</p>
              </div>
            </div>
            <Button variant="secondary" size="sm" onClick={handleExportData}>
              Export
            </Button>
          </div>
          <div className="flex items-center justify-between p-4 bg-card/50 rounded-lg">
            <div className="flex items-center gap-3">
              <FiUpload className="w-5 h-5 text-primary" />
              <div>
                <p className="font-medium">Import Data</p>
                <p className="text-sm text-gray-400">Import data from JSON file</p>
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
              <Button
                variant="secondary"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
              >
                Import
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {/* Danger Zone */}
      <Card className="space-y-4 border-danger/30">
        <h2 className="text-xl font-bold text-danger">Danger Zone</h2>
        <div className="space-y-3">
          <div className="flex items-center justify-between p-4 bg-danger/50 rounded-lg">
            <div className="flex items-center gap-3">
              <FiTrash2 className="w-5 h-5 text-danger" />
              <div>
                <p className="font-medium text-danger">Delete Account</p>
                <p className="text-sm text-gray-400">Permanently delete your account and data</p>
              </div>
            </div>
            <Button variant="danger" size="sm" onClick={handleDeleteAccount}>
              Delete
            </Button>
          </div>
        </div>
      </Card>

      {/* Logout */}
      <Card>
        <Button
          variant="secondary"
          className="w-full"
          icon={FiLogOut}
          onClick={logout}
        >
          Logout
        </Button>
      </Card>
    </motion.div>
  );
};

export default Settings;
