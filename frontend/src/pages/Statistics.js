import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import {
  BarChart,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area,
  Bar,
  LineChart,
  Line,
} from 'recharts';
import { format } from 'date-fns';
import { analyticsService } from '../services/analyticsService';
import { useAuth } from '../context/AuthContext';
import { queryKeys } from '../lib/queryClient';
import Card from '../components/ui/Card';

const COLORS = ['#8B5CF6', '#06B6D4', '#22C55E', '#F59E0B', '#EF4444', '#EC4899'];

const Statistics = () => {
  const { user } = useAuth();
  const userId = user?._id || user?.id;
  const [period, setPeriod] = useState('weekly');

  const { data: analytics = null, isLoading: loading } = useQuery({
    queryKey: queryKeys.analyticsPeriod(userId, period),
    queryFn: async () => {
      let response;
      switch (period) {
        case 'daily':
          response = await analyticsService.getDailyAnalytics();
          break;
        case 'weekly':
          response = await analyticsService.getWeeklyAnalytics();
          break;
        case 'monthly':
          response = await analyticsService.getMonthlyAnalytics();
          break;
        case 'yearly':
          response = await analyticsService.getYearlyAnalytics();
          break;
        default:
          response = await analyticsService.getWeeklyAnalytics();
          break;
      }
      return response.data.analytics || null;
    },
    enabled: Boolean(userId),
    placeholderData: keepPreviousData,
    staleTime: 60 * 1000,
  });

  const { data: overallStats = null } = useQuery({
    queryKey: queryKeys.stats(userId),
    queryFn: () => analyticsService.getAllStats().then((res) => res.data.stats || null),
    enabled: Boolean(userId),
    staleTime: 60 * 1000,
  });

  const chartData = useMemo(() => {
    if (!analytics) return [];
    switch (period) {
      case 'daily':
        return [
          { name: 'Completed', value: analytics.completed || 0 },
          { name: 'Pending', value: analytics.pending || 0 },
        ];
      case 'weekly':
        return (
          analytics.dailyData?.map((d) => ({
            name: format(new Date(`${d.date}T00:00:00`), 'EEE'),
            completed: d.completed,
            pending: d.pending,
            xpEarned: d.xpEarned,
          })) || []
        );
      case 'monthly':
        return Object.entries(analytics.categoryDistribution || {}).map(([category, data]) => ({
          name: category,
          completed: data.completed,
          pending: Math.max((data.total || 0) - (data.completed || 0), 0),
          total: data.total,
        }));
      case 'yearly':
        return (
          analytics.monthlyData?.map((d) => ({
            name: new Date(0, d.month).toLocaleString('default', { month: 'short' }),
            completed: d.completed,
            pending: d.pending ?? Math.max((d.total || 0) - (d.completed || 0), 0),
            total: d.total,
            xpEarned: d.xpEarned,
          })) || []
        );
      default:
        return [];
    }
  }, [analytics, period]);

  const priorityData = useMemo(() => {
    if (!analytics?.priorityDistribution) return [];
    return Object.entries(analytics.priorityDistribution)
      .filter(([, count]) => count > 0)
      .map(([priority, count]) => ({
        name: priority.charAt(0).toUpperCase() + priority.slice(1),
        value: count,
      }));
  }, [analytics]);

  const categoryDistributionData = useMemo(
    () =>
      Object.entries(overallStats?.categoryStats || {}).map(([category, val]) => ({
        name: category,
        completed: val.completed,
        total: val.total,
      })),
    [overallStats]
  );

  const xpGrowthData = useMemo(
    () =>
      (overallStats?.xpGrowth || []).map((d) => ({
        name: format(new Date(`${d.date}T00:00:00`), 'MMM d'),
        xp: d.xp,
      })),
    [overallStats]
  );

  if (loading && !analytics) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="h-44 bg-card rounded-xl animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.35 }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold">Analytics & Telemetry</h1>
          <p className="text-sm text-text-muted">
            Track XP growth, consistency, category breakdown, and completion trends.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {['daily', 'weekly', 'monthly', 'yearly'].map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className={`px-4 py-2 rounded-lg text-sm font-semibold capitalize transition-colors ${
                period === p
                  ? 'bg-gradient-to-r from-primary to-secondary text-white shadow-neon-purple'
                  : 'bg-card text-text-muted hover:text-white border border-white/10'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Period Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="text-center space-y-1">
          <p className="text-text-muted text-xs uppercase tracking-wider">Period Missions</p>
          <p className="text-3xl font-extrabold">{analytics?.total || 0}</p>
        </Card>
        <Card className="text-center space-y-1">
          <p className="text-text-muted text-xs uppercase tracking-wider">Completed</p>
          <p className="text-3xl font-extrabold text-success">{analytics?.completed || 0}</p>
        </Card>
        <Card className="text-center space-y-1">
          <p className="text-text-muted text-xs uppercase tracking-wider">Pending</p>
          <p className="text-3xl font-extrabold text-warning">{analytics?.pending || 0}</p>
        </Card>
        <Card className="text-center space-y-1">
          <p className="text-text-muted text-xs uppercase tracking-wider">Completion Rate</p>
          <p className="text-3xl font-extrabold text-secondary">{analytics?.completionRate || 0}%</p>
        </Card>
      </div>

      {/* Overall Consistency Metrics */}
      {overallStats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="p-4">
            <p className="text-xs text-text-muted">Current / Longest Streak</p>
            <p className="text-xl font-bold text-warning mt-1">
              🔥 {overallStats.currentStreak}d / {overallStats.longestStreak}d
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-text-muted">Most Productive Day</p>
            <p className="text-xl font-bold text-primary mt-1">
              {overallStats.mostProductiveDay}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-text-muted">Avg Overall Completion</p>
            <p className="text-xl font-bold text-success mt-1">
              {overallStats.completionRate}%
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-text-muted">Productivity Score</p>
            <p className="text-xl font-bold text-secondary mt-1">
              {overallStats.productivityScore}%
            </p>
          </Card>
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="space-y-4">
          <h2 className="text-lg font-bold">Task Completion Trends ({period})</h2>
          <ResponsiveContainer width="100%" height={280}>
            {period === 'daily' ? (
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={90}
                  dataKey="value"
                >
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#101727', border: '1px solid rgba(139,92,246,0.3)' }} />
              </PieChart>
            ) : (
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="name" stroke="#94A3B8" fontSize={12} />
                <YAxis stroke="#94A3B8" fontSize={12} />
                <Tooltip contentStyle={{ backgroundColor: '#101727', border: '1px solid rgba(139,92,246,0.3)' }} />
                <Legend />
                <Bar dataKey="completed" fill="#22C55E" name="Completed" radius={[4, 4, 0, 0]} />
                <Bar dataKey="pending" fill="#F59E0B" name="Pending" radius={[4, 4, 0, 0]} />
              </BarChart>
            )}
          </ResponsiveContainer>
        </Card>

        {/* 14-Day XP Growth */}
        <Card className="space-y-4">
          <h2 className="text-lg font-bold">14-Day XP Growth</h2>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={xpGrowthData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
              <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} />
              <YAxis stroke="#94A3B8" fontSize={12} />
              <Tooltip contentStyle={{ backgroundColor: '#101727', border: '1px solid rgba(6,182,212,0.3)' }} />
              <Area type="monotone" dataKey="xp" stroke="#8B5CF6" fill="#8B5CF6" fillOpacity={0.3} name="XP Earned" />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        {/* Category Distribution */}
        <Card className="space-y-4">
          <h2 className="text-lg font-bold">Category Distribution</h2>
          {categoryDistributionData.length === 0 ? (
            <p className="text-sm text-text-muted text-center py-12">Complete missions to see category analytics.</p>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={categoryDistributionData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis type="number" stroke="#94A3B8" fontSize={12} />
                <YAxis dataKey="name" type="category" stroke="#94A3B8" width={85} fontSize={12} />
                <Tooltip contentStyle={{ backgroundColor: '#101727', border: '1px solid rgba(139,92,246,0.3)' }} />
                <Legend />
                <Bar dataKey="completed" fill="#06B6D4" name="Completed" radius={[0, 4, 4, 0]} />
                <Bar dataKey="total" fill="#8B5CF6" name="Total" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>

        {/* Priority Distribution */}
        <Card className="space-y-4">
          <h2 className="text-lg font-bold">Priority Distribution</h2>
          {priorityData.length === 0 ? (
            <p className="text-sm text-text-muted text-center py-12">No missions in this period.</p>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={priorityData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={90}
                  dataKey="value"
                >
                  {priorityData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#101727', border: '1px solid rgba(139,92,246,0.3)' }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </Card>

        {/* Period XP Curve when weekly/yearly */}
        {(period === 'weekly' || period === 'yearly') && (
          <Card className="lg:col-span-2 space-y-4">
            <h2 className="text-lg font-bold">Period XP Velocity ({period})</h2>
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="name" stroke="#94A3B8" fontSize={12} />
                <YAxis stroke="#94A3B8" fontSize={12} />
                <Tooltip contentStyle={{ backgroundColor: '#101727', border: '1px solid rgba(6,182,212,0.3)' }} />
                <Line type="monotone" dataKey="xpEarned" stroke="#06B6D4" strokeWidth={2.5} dot={{ r: 4 }} name="XP Earned" />
              </LineChart>
            </ResponsiveContainer>
          </Card>
        )}
      </div>
    </motion.div>
  );
};

export default Statistics;
