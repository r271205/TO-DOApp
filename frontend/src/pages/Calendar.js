import React, { useState, useMemo } from 'react';
import Calendar from 'react-calendar';
import 'react-calendar/dist/Calendar.css';
import { motion } from 'framer-motion';
import { FiPlus, FiFilter, FiCheck, FiZap } from 'react-icons/fi';
import { format, startOfWeek, addDays, startOfYear, eachDayOfInterval, endOfYear } from 'date-fns';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { taskService } from '../services/taskService';
import { analyticsService } from '../services/analyticsService';
import { useAuth } from '../context/AuthContext';
import { queryKeys } from '../lib/queryClient';
import { useTaskMutations } from '../hooks/useTaskMutations';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import ProgressBar from '../components/ui/ProgressBar';
import LevelUpModal from '../components/ui/LevelUpModal';
import TaskForm from '../components/TaskForm';

const CalendarPage = () => {
  const qc = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id || user?._id;
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [activeMonthDate, setActiveMonthDate] = useState(new Date());
  const [viewMode, setViewMode] = useState('monthly');
  const [hoveredCell, setHoveredCell] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [showFilter, setShowFilter] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [levelUpState, setLevelUpState] = useState({ open: false, level: 1, rank: '', xpEarned: 0, badges: [] });

  const { toggleTaskStatus, isTaskPending } = useTaskMutations({
    onLevelOrBadge: setLevelUpState,
  });

  // Shared cached tasks query (no redundant fetches when switching dates/views!)
  const { data: allTasks = [], isLoading: tasksLoading } = useQuery({
    queryKey: queryKeys.tasks(userId, {}),
    queryFn: () => taskService.getTasks().then((r) => r.data.tasks || []),
    enabled: Boolean(userId),
    staleTime: 45 * 1000,
  });

  const activeMonth = activeMonthDate.getMonth() + 1;
  const activeYear = activeMonthDate.getFullYear();

  const { data: calendarData = {} } = useQuery({
    queryKey: queryKeys.calendarMonth(userId, activeYear, activeMonth),
    queryFn: () =>
      taskService.getCalendarData({ month: activeMonth, year: activeYear }).then((r) => r.data.calendarData || {}),
    enabled: Boolean(userId),
    staleTime: 60 * 1000,
  });

  const currentYear = new Date().getFullYear();
  const { data: heatmapData = {} } = useQuery({
    queryKey: queryKeys.heatmap(userId, currentYear),
    queryFn: () => analyticsService.getHeatmapData({ year: currentYear }).then((r) => r.data.heatmapData || {}),
    enabled: Boolean(userId),
    staleTime: 2 * 60 * 1000,
  });

  const selectedKey = format(selectedDate, 'yyyy-MM-dd');

  const { tasks, weekTasksByDay } = useMemo(() => {
    const byDay = {};
    for (const t of allTasks) {
      const k = t.selectedDate ? t.selectedDate.slice(0, 10) : '';
      if (!k) continue;
      if (!byDay[k]) byDay[k] = [];
      byDay[k].push(t);
    }
    const dayList = (byDay[selectedKey] || []).filter(
      (t) => statusFilter === 'all' || t.status === statusFilter
    );
    return { tasks: dayList, weekTasksByDay: byDay };
  }, [allTasks, selectedKey, statusFilter]);

  const getTileContent = ({ date, view }) => {
    if (view !== 'month') return null;
    const dateKey = format(date, 'yyyy-MM-dd');
    const data = calendarData[dateKey];
    if (!data || data.total === 0) return null;

    const completionRate = Math.round((data.completed / data.total) * 100);
    let colorClass = 'bg-warning';
    if (completionRate === 100) colorClass = 'bg-success';
    else if (completionRate >= 50) colorClass = 'bg-secondary';
    else if (data.overdue > 0) colorClass = 'bg-danger';

    return (
      <div className="flex items-center justify-center gap-0.5 mt-1">
        <span className={`w-2 h-2 rounded-full ${colorClass}`} />
        <span className="text-[9px] text-text-muted">{data.completed}/{data.total}</span>
      </div>
    );
  };

  const getTileClassName = ({ date, view }) => {
    if (view !== 'month') return '';
    const dateKey = format(date, 'yyyy-MM-dd');
    const data = calendarData[dateKey];
    const today = new Date();
    const isToday =
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear();

    let intensity = '';
    if (data && data.total > 0) {
      const rate = data.completed / data.total;
      if (rate === 1) intensity = 'bg-success/15';
      else if (rate >= 0.5) intensity = 'bg-primary/15';
      else intensity = 'bg-warning/10';
    }

    return `${intensity} ${isToday ? 'ring-1 ring-accent font-bold' : ''} rounded-lg`;
  };

  const selectedDayTasksAll = weekTasksByDay[selectedKey] || [];
  const selectedDayStats = {
    total: selectedDayTasksAll.length,
    completed: selectedDayTasksAll.filter((t) => t.status === 'completed').length,
  };
  const selectedDayPct =
    selectedDayStats.total > 0
      ? Math.round((selectedDayStats.completed / selectedDayStats.total) * 100)
      : 0;

  const weekStart = startOfWeek(selectedDate, { weekStartsOn: 1 });
  const weekDays = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);

  const yearDays = useMemo(
    () =>
      eachDayOfInterval({
        start: startOfYear(new Date(currentYear, 0, 1)),
        end: endOfYear(new Date(currentYear, 0, 1)),
      }),
    [currentYear]
  );

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold">Mission Calendar</h1>
          <p className="text-sm text-text-muted">
            Switch views, inspect daily completion rates, and track your annual streak heatmap.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex bg-surface p-1 rounded-lg border border-white/10">
            {['monthly', 'weekly', 'daily'].map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold capitalize transition-colors ${
                  viewMode === mode ? 'bg-primary text-white' : 'text-text-muted hover:text-white'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
          <Button variant="secondary" size="sm" icon={FiFilter} onClick={() => setShowFilter((prev) => !prev)}>
            Filter
          </Button>
          <Button size="sm" icon={FiPlus} onClick={() => setShowModal(true)}>
            Add Mission
          </Button>
        </div>
      </div>

      {showFilter && (
        <div className="flex flex-wrap gap-2">
          {['all', 'pending', 'completed', 'incomplete'].map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                statusFilter === status
                  ? 'bg-primary text-white'
                  : 'bg-card text-text-muted hover:text-white'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          {viewMode === 'monthly' && (
            <Calendar
              onChange={(date) => {
                setSelectedDate(date);
                setActiveMonthDate(date);
              }}
              onActiveStartDateChange={({ activeStartDate }) => {
                if (activeStartDate) setActiveMonthDate(activeStartDate);
              }}
              value={selectedDate}
              tileContent={getTileContent}
              tileClassName={getTileClassName}
              className="w-full bg-transparent border-none text-inherit"
              next2Label={null}
              prev2Label={null}
            />
          )}

          {viewMode === 'weekly' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold">Week of {format(weekStart, 'MMM d, yyyy')}</h2>
                <div className="flex gap-2">
                  <Button size="sm" variant="secondary" onClick={() => setSelectedDate(addDays(selectedDate, -7))}>
                    Prev Week
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => setSelectedDate(addDays(selectedDate, 7))}>
                    Next Week
                  </Button>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-7 gap-2">
                {weekDays.map((day) => {
                  const key = format(day, 'yyyy-MM-dd');
                  const dayList = weekTasksByDay[key] || [];
                  const doneCount = dayList.filter((t) => t.status === 'completed').length;
                  const isSelected = key === selectedKey;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSelectedDate(day)}
                      className={`p-3 rounded-xl border text-left transition-colors ${
                        isSelected
                          ? 'bg-primary/20 border-primary'
                          : 'bg-surface/70 border-white/10 hover:border-primary/40'
                      }`}
                    >
                      <p className="text-xs text-text-muted">{format(day, 'EEE')}</p>
                      <p className="text-lg font-bold">{format(day, 'd')}</p>
                      <p className="text-[11px] text-accent mt-2">
                        {doneCount}/{dayList.length} done
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {viewMode === 'daily' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold">{format(selectedDate, 'EEEE, MMMM d, yyyy')}</h2>
                <div className="flex gap-2">
                  <Button size="sm" variant="secondary" onClick={() => setSelectedDate(addDays(selectedDate, -1))}>
                    Prev Day
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => setSelectedDate(addDays(selectedDate, 1))}>
                    Next Day
                  </Button>
                </div>
              </div>
              <ProgressBar value={selectedDayPct} max={100} showLabel label="Daily Completion" />
              <div className="space-y-2 pt-2">
                {tasks.length === 0 ? (
                  <p className="text-center text-text-muted py-10">No missions for this day.</p>
                ) : (
                  tasks.map((task) => (
                    <div
                      key={task._id}
                      className="p-3.5 rounded-xl bg-surface/70 border border-white/10 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <button
                          type="button"
                          disabled={isTaskPending(task._id)}
                          onClick={() => toggleTaskStatus(task)}
                          className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                            task.status === 'completed'
                              ? 'bg-success border-success text-white'
                              : 'border-text-muted hover:border-primary'
                          }`}
                        >
                          {task.status === 'completed' && <FiCheck className="w-3.5 h-3.5" />}
                        </button>
                        <div className="min-w-0">
                          <p className={`font-semibold text-sm truncate ${task.status === 'completed' ? 'line-through text-text-muted' : ''}`}>
                            {task.title}
                          </p>
                          <p className="text-xs text-text-muted">
                            {task.category} {task.startTime ? `• ${task.startTime}` : ''}
                          </p>
                        </div>
                      </div>
                      <Badge variant={task.status === 'completed' ? 'success' : 'secondary'} size="sm">
                        {task.status}
                      </Badge>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </Card>

        <Card className="space-y-4">
          <div>
            <h2 className="text-xl font-bold">{format(selectedDate, 'MMMM d, yyyy')}</h2>
            <p className="text-xs text-text-muted mt-1">
              {selectedDayStats.completed}/{selectedDayStats.total} missions completed ({selectedDayPct}%)
            </p>
          </div>
          <ProgressBar value={selectedDayPct} max={100} size="sm" />

          <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
            {tasksLoading && allTasks.length === 0 ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-16 bg-surface rounded-lg animate-pulse" />
                ))}
              </div>
            ) : tasks.length === 0 ? (
              <p className="text-text-muted text-center py-8 text-sm">No missions for this date</p>
            ) : (
              tasks.map((task) => (
                <div
                  key={task._id}
                  className="p-3.5 bg-surface/75 border border-white/10 rounded-xl space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <button
                        type="button"
                        disabled={isTaskPending(task._id)}
                        onClick={() => toggleTaskStatus(task)}
                        className={`w-5 h-5 rounded-full border flex items-center justify-center flex-shrink-0 ${
                          task.status === 'completed'
                            ? 'bg-success border-success text-white'
                            : 'border-text-muted hover:border-primary'
                        }`}
                      >
                        {task.status === 'completed' && <FiCheck className="w-3 h-3" />}
                      </button>
                      <h3 className={`font-medium text-sm truncate ${task.status === 'completed' ? 'line-through text-text-muted' : ''}`}>
                        {task.title}
                      </h3>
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
                  <div className="flex items-center justify-between text-xs text-text-muted">
                    <span className="capitalize">{task.category}</span>
                    {task.xpEarned > 0 && (
                      <span className="text-accent flex items-center gap-0.5">
                        <FiZap className="w-3 h-3" />+{task.xpEarned} XP
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      {/* GitHub-Style Contribution Heatmap */}
      <Card className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold">{currentYear} Productivity Heatmap</h2>
            <p className="text-xs text-text-muted">
              Hover any day to inspect completed missions and XP earned.
            </p>
          </div>
          {hoveredCell && (
            <div className="text-xs px-3 py-1.5 rounded-lg bg-surface border border-primary/30 text-text-main">
              <strong>{hoveredCell.date}</strong>: {hoveredCell.count} done ({hoveredCell.xpEarned} XP)
            </div>
          )}
        </div>

        <div className="overflow-x-auto pb-2">
          <div className="grid grid-flow-col grid-rows-7 gap-1 w-max">
            {yearDays.map((day) => {
              const key = format(day, 'yyyy-MM-dd');
              const cell = heatmapData[key] || { count: 0, xpEarned: 0 };
              const levelClass =
                cell.count === 0
                  ? 'bg-surface border border-white/5'
                  : cell.count === 1
                  ? 'bg-success/25'
                  : cell.count <= 3
                  ? 'bg-success/50'
                  : cell.count <= 5
                  ? 'bg-success/75'
                  : 'bg-success';

              return (
                <button
                  key={key}
                  type="button"
                  onMouseEnter={() => setHoveredCell({ date: key, ...cell })}
                  onClick={() => setSelectedDate(day)}
                  title={`${key}: ${cell.count} completed • ${cell.xpEarned} XP`}
                  className={`w-3 h-3 rounded-sm transition-transform hover:scale-125 ${levelClass}`}
                />
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-text-muted">
          <span>Less</span>
          <div className="flex gap-1">
            <div className="w-3 h-3 rounded-sm bg-surface border border-white/5" />
            <div className="w-3 h-3 rounded-sm bg-success/25" />
            <div className="w-3 h-3 rounded-sm bg-success/50" />
            <div className="w-3 h-3 rounded-sm bg-success/75" />
            <div className="w-3 h-3 rounded-sm bg-success" />
          </div>
          <span>More</span>
        </div>
      </Card>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Deploy Mission" size="lg">
        <TaskForm
          selectedDate={selectedKey}
          onSuccess={() => {
            setShowModal(false);
            qc.invalidateQueries({ queryKey: queryKeys.tasksAllPrefix(userId) });
            qc.invalidateQueries({ queryKey: ['calendar', userId] });
            toast.success('Mission deployed!');
          }}
          onCancel={() => setShowModal(false)}
        />
      </Modal>

      <LevelUpModal
        isOpen={levelUpState.open}
        onClose={() => setLevelUpState((prev) => ({ ...prev, open: false }))}
        level={levelUpState.level}
        rank={levelUpState.rank}
        xpEarned={levelUpState.xpEarned}
        badges={levelUpState.badges}
      />
    </motion.div>
  );
};

export default CalendarPage;
