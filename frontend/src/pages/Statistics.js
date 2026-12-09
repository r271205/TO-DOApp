import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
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
} from 'recharts';
import { analyticsService } from '../services/analyticsService';
import Card from '../components/ui/Card';
import { format } from 'date-fns';

const Statistics = () => {
  const [period, setPeriod] = useState('weekly');
  const [analytics, setAnalytics] = useState(null);
  const [heatmapData, setHeatmapData] = useState(null);
  const [loading, setLoading] = useState(true);

  const COLORS = ['#6366F1', '#8B5CF6', '#06B6D4', '#10B981', '#F59E0B', '#EF4444'];

  const fetchAnalytics = useCallback(async () => {
    try {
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
      setAnalytics(response.data.analytics);
    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  useEffect(() => {
    fetchHeatmapData();
  }, []);

  const fetchHeatmapData = async () => {
    try {
      const response = await analyticsService.getHeatmapData({
        year: new Date().getFullYear(),
      });
      setHeatmapData(response.data.heatmapData);
    } catch (error) {
      console.error('Error fetching heatmap data:', error);
    }
  };

  const getChartData = () => {
    if (!analytics) return [];

    switch (period) {
      case 'daily':
        return [
          { name: 'Completed', value: analytics.completed || 0 },
          { name: 'Pending', value: analytics.pending || 0 },
        ];
      case 'weekly':
        return analytics.dailyData?.map((d) => ({
          name: format(new Date(`${d.date}T00:00:00`), 'EEE'),
          completed: d.completed,
          pending: d.pending,
          xpEarned: d.xpEarned,
        })) || [];
      case 'monthly':
        return Object.entries(analytics.categoryDistribution || {}).map(([category, data]) => ({
          name: category,
          completed: data.completed,
          pending: Math.max((data.total || 0) - (data.completed || 0), 0),
          total: data.total,
        }));
      case 'yearly':
        return analytics.monthlyData?.map((d) => ({
          name: new Date(0, d.month).toLocaleString('default', { month: 'short' }),
          completed: d.completed,
          pending: d.pending ?? Math.max((d.total || 0) - (d.completed || 0), 0),
          total: d.total,
          xpEarned: d.xpEarned,
        })) || [];
      default:
        return [];
    }
  };

  const getPriorityData = () => {
    if (!analytics?.priorityDistribution) return [];
    return Object.entries(analytics.priorityDistribution).map(([priority, count]) => ({
      name: priority.charAt(0).toUpperCase() + priority.slice(1),
      value: count,
    }));
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="h-64 bg-card rounded-xl animate-pulse" />
        ))}
      </div>
    );
  }

  const chartData = getChartData();
  const priorityData = getPriorityData();

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-3xl font-bold">Statistics</h1>
        <div className="flex gap-2">
          {['daily', 'weekly', 'monthly', 'yearly'].map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-4 py-2 rounded-lg capitalize transition-colors ${
                period === p
                  ? 'bg-primary text-white'
                  : 'bg-card text-gray-400 hover:text-white'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="text-center space-y-2">
          <p className="text-gray-400 text-sm">Total Tasks</p>
          <p className="text-3xl font-bold">{analytics?.total || 0}</p>
        </Card>
        <Card className="text-center space-y-2">
          <p className="text-gray-400 text-sm">Completed</p>
          <p className="text-3xl font-bold text-success">{analytics?.completed || 0}</p>
        </Card>
        <Card className="text-center space-y-2">
          <p className="text-gray-400 text-sm">Pending</p>
          <p className="text-3xl font-bold text-warning">{analytics?.pending || 0}</p>
        </Card>
        <Card className="text-center space-y-2">
          <p className="text-gray-400 text-sm">Completion Rate</p>
          <p className="text-3xl font-bold text-primary">{analytics?.completionRate || 0}%</p>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Main Chart */}
        <Card className="space-y-4">
          <h2 className="text-xl font-bold">Task Overview</h2>
          <ResponsiveContainer width="100%" height={300}>
            {period === 'daily' ? (
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            ) : (
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                <XAxis dataKey="name" stroke="#9CA3AF" />
                <YAxis stroke="#9CA3AF" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1E293B', border: '1px solid rgba(255,255,255,0.1)' }}
                />
                <Legend />
                <Bar dataKey="completed" fill="#10B981" name="Completed" />
                <Bar dataKey="pending" fill="#F59E0B" name="Pending" />
              </BarChart>
            )}
          </ResponsiveContainer>
        </Card>

        {/* Priority Distribution */}
        <Card className="space-y-4">
          <h2 className="text-xl font-bold">Priority Distribution</h2>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={priorityData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {priorityData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </Card>

        {/* XP Trend */}
        {period !== 'daily' && (
          <Card className="space-y-4">
            <h2 className="text-xl font-bold">XP Trend</h2>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                <XAxis dataKey="name" stroke="#9CA3AF" />
                <YAxis stroke="#9CA3AF" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1E293B', border: '1px solid rgba(255,255,255,0.1)' }}
                />
                <Area
                  type="monotone"
                  dataKey="xpEarned"
                  stroke="#6366F1"
                  fill="#6366F1"
                  fillOpacity={0.3}
                />
              </AreaChart>
            </ResponsiveContainer>
          </Card>
        )}

        {/* Category Performance */}
        {period === 'monthly' && (
          <Card className="space-y-4">
            <h2 className="text-xl font-bold">Category Performance</h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                <XAxis type="number" stroke="#9CA3AF" />
                <YAxis dataKey="name" type="category" stroke="#9CA3AF" width={80} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1E293B', border: '1px solid rgba(255,255,255,0.1)' }}
                />
                <Bar dataKey="completed" fill="#10B981" />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        )}
      </div>

      {/* Contribution Heatmap */}
      {heatmapData && (
        <Card className="space-y-4">
          <h2 className="text-xl font-bold">Contribution Heatmap</h2>
          <div className="flex flex-wrap gap-1">
            {Object.entries(heatmapData).map(([date, data]) => {
              const intensity = Math.min(data.count / 5, 1);
              const bgColor = intensity === 0
                ? 'bg-card'
                : intensity < 0.2
                ? 'bg-success/20'
                : intensity < 0.4
                ? 'bg-success/40'
                : intensity < 0.6
                ? 'bg-success/60'
                : intensity < 0.8
                ? 'bg-success/80'
                : 'bg-success';
              return (
                <div
                  key={date}
                  className={`w-3 h-3 rounded-sm ${bgColor}`}
                  title={`${date}: ${data.count} tasks`}
                />
              );
            })}
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-400">
            <span>Less</span>
            <div className="flex gap-1">
              <div className="w-3 h-3 rounded-sm bg-card" />
              <div className="w-3 h-3 rounded-sm bg-success/20" />
              <div className="w-3 h-3 rounded-sm bg-success/40" />
              <div className="w-3 h-3 rounded-sm bg-success/60" />
              <div className="w-3 h-3 rounded-sm bg-success/80" />
              <div className="w-3 h-3 rounded-sm bg-success" />
            </div>
            <span>More</span>
          </div>
        </Card>
      )}
    </motion.div>
  );
};

export default Statistics;
