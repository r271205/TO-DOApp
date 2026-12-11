import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiUser, FiMail, FiLock, FiUserPlus, FiAtSign } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Card from '../components/ui/Card';

const Register = () => {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [formData, setFormData] = useState({
    name: '',
    username: '',
    email: '',
    password: '',
  });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await register(formData.name, formData.email, formData.password, formData.username);
      toast.success('Player profile created!');
      navigate('/dashboard');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md"
      >
        <Card className="space-y-6">
          <div className="text-center">
            <p className="text-xs font-label uppercase tracking-[0.25em] text-accent font-semibold mb-1">
              LEVELUP • Your Life. Your Game.
            </p>
            <h1 className="text-3xl font-extrabold gradient-text mb-2">Create Player</h1>
            <p className="text-text-muted text-sm">Complete tasks, earn XP, level up & compete</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Player Name"
              type="text"
              name="name"
              icon={FiUser}
              placeholder="Enter your name"
              value={formData.name}
              onChange={handleChange}
              required
            />
            <Input
              label="Username (for leaderboards & friends)"
              type="text"
              name="username"
              icon={FiAtSign}
              placeholder="e.g. cyber_rajan"
              value={formData.username}
              onChange={handleChange}
            />
            <Input
              label="Email"
              type="email"
              name="email"
              icon={FiMail}
              placeholder="Enter your email"
              value={formData.email}
              onChange={handleChange}
              required
            />
            <Input
              label="Password"
              type="password"
              name="password"
              icon={FiLock}
              placeholder="Create a password (min 6 chars)"
              value={formData.password}
              onChange={handleChange}
              required
              minLength={6}
            />
            <Button type="submit" className="w-full" icon={FiUserPlus} loading={loading}>
              Enter the Arena
            </Button>
          </form>

          <p className="text-center text-text-muted text-sm">
            Already have an account?{' '}
            <Link to="/login" className="text-primary hover:text-secondary transition-colors">
              Sign in
            </Link>
          </p>
        </Card>
      </motion.div>
    </div>
  );
};

export default Register;
