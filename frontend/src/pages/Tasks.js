import React, { useState, useMemo, useCallback, memo } from 'react';
import { motion } from 'framer-motion';
import {
  FiSearch,
  FiPlus,
  FiEdit2,
  FiTrash2,
  FiCheck,
  FiMove,
  FiZap,
  FiCrosshair,
  FiEye,
} from 'react-icons/fi';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { taskService } from '../services/taskService';
import { bossService } from '../services/bossService';
import { useAuth } from '../context/AuthContext';
import { queryKeys } from '../lib/queryClient';
import { useTaskMutations } from '../hooks/useTaskMutations';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import Modal from '../components/ui/Modal';
import LevelUpModal from '../components/ui/LevelUpModal';
import TaskForm from '../components/TaskForm';
import ProgressBar from '../components/ui/ProgressBar';

const DIFFICULTY_XP = { easy: 10, medium: 20, hard: 35, epic: 50 };

const formatTaskDate = (dateValue) => {
  if (!dateValue) return '';
  if (typeof dateValue === 'string' && /^\d{4}-\d{2}-\d{2}/.test(dateValue)) {
    const [y, m, d] = dateValue.slice(0, 10).split('-').map(Number);
    return format(new Date(y, m - 1, d), 'MMM d, yyyy');
  }
  return format(new Date(dateValue), 'MMM d, yyyy');
};

const getPriorityColor = (priority) => {
  switch (priority) {
    case 'urgent':
      return 'danger';
    case 'high':
      return 'warning';
    case 'medium':
      return 'default';
    case 'low':
      return 'secondary';
    default:
      return 'default';
  }
};

const MissionCard = memo(({
  task,
  isPending,
  onToggle,
  onDetail,
  onEdit,
  onDelete,
  onDragStart,
  onDrop,
}) => {
  const xpReward = task.xpEarned || DIFFICULTY_XP[task.difficulty] || 20;
  const isCompleted = task.status === 'completed';

  return (
    <div
      draggable
      onDragStart={() => onDragStart(task._id)}
      onDragOver={(e) => e.preventDefault()}
      onDrop={() => onDrop(task._id)}
      className={`p-4 rounded-xl border transition-colors duration-150 ${
        isCompleted
          ? 'bg-success/10 border-success/30'
          : task.status === 'incomplete'
          ? 'bg-danger/10 border-danger/30'
          : 'glass hover:border-primary/40'
      }`}
    >
      <div className="flex items-start gap-3">
        <div className="mt-1.5 text-text-muted cursor-grab hidden sm:block" title="Drag to reorder">
          <FiMove className="w-4 h-4" />
        </div>

        <button
          type="button"
          disabled={isPending}
          onClick={() => onToggle(task)}
          aria-label={isCompleted ? 'Mark incomplete' : 'Complete mission'}
          className={`mt-1 w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-transform active:scale-90 ${
            isCompleted
              ? 'bg-success border-success text-white'
              : 'border-text-muted hover:border-primary'
          } ${isPending ? 'opacity-60' : ''}`}
        >
          {isCompleted && <FiCheck className="w-4 h-4" />}
        </button>

        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <h3 className={`font-bold ${isCompleted ? 'line-through text-text-muted' : ''}`}>
              {task.title}
            </h3>
            <div className="flex items-center gap-1.5 flex-shrink-0">
              <Badge variant="info" size="sm">
                <FiZap className="w-3 h-3 mr-0.5" />+{xpReward} XP
              </Badge>
              <Badge variant={getPriorityColor(task.priority)} size="sm">
                {task.priority}
              </Badge>
              <button
                type="button"
                onClick={() => onDetail(task)}
                className="p-2 text-text-muted hover:text-accent hover:bg-white/10 rounded-lg transition-colors"
                title="Mission Details"
              >
                <FiEye className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onEdit(task)}
                className="p-2 text-text-muted hover:text-primary hover:bg-white/10 rounded-lg transition-colors"
              >
                <FiEdit2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(task._id)}
                className="p-2 text-text-muted hover:text-danger hover:bg-white/10 rounded-lg transition-colors"
              >
                <FiTrash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {task.description && (
            <p className="text-sm text-text-muted line-clamp-2">{task.description}</p>
          )}

          <div className="flex flex-wrap items-center gap-2 text-xs text-text-muted">
            <span>{formatTaskDate(task.selectedDate)}</span>
            {task.startTime && task.endTime && (
              <span>• {task.startTime} - {task.endTime}</span>
            )}
            <Badge variant="default" size="sm">{task.difficulty || 'medium'}</Badge>
            <Badge variant="secondary" size="sm">{task.category}</Badge>
          </div>

          {task.tags && task.tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {task.tags.map((tag) => (
                <Badge key={tag} variant="default" size="sm">#{tag}</Badge>
              ))}
            </div>
          )}

          {task.checklist && task.checklist.length > 0 && (
            <div className="space-y-1">
              <ProgressBar
                value={task.checklist.filter((c) => c.completed).length}
                max={task.checklist.length}
                size="sm"
              />
              <p className="text-xs text-text-muted">
                {task.checklist.filter((c) => c.completed).length}/{task.checklist.length} steps
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

MissionCard.displayName = 'MissionCard';

const Tasks = () => {
  const qc = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id || user?._id;
  const [showModal, setShowModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [detailTask, setDetailTask] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [filterDifficulty, setFilterDifficulty] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [draggedId, setDraggedId] = useState(null);
  const [levelUpState, setLevelUpState] = useState({ open: false, level: 1, rank: '', xpEarned: 0, badges: [] });

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: queryKeys.tasks(userId, {}),
    queryFn: () => taskService.getTasks().then((r) => r.data.tasks || []),
    enabled: Boolean(userId),
    staleTime: 45 * 1000,
  });

  const { toggleTaskStatus, isTaskPending } = useTaskMutations({
    onLevelOrBadge: setLevelUpState,
  });

  // Compute filtered list in useMemo instead of duplicate state + useEffect
  const filteredTasks = useMemo(() => {
    let filtered = tasks;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (task) =>
          (task.title || '').toLowerCase().includes(q) ||
          (task.description || '').toLowerCase().includes(q) ||
          (task.tags || []).some((tag) => tag.toLowerCase().includes(q))
      );
    }
    if (filterStatus !== 'all') {
      filtered = filtered.filter((task) => task.status === filterStatus);
    }
    if (filterPriority !== 'all') {
      filtered = filtered.filter((task) => task.priority === filterPriority);
    }
    if (filterDifficulty !== 'all') {
      filtered = filtered.filter((task) => (task.difficulty || 'medium') === filterDifficulty);
    }
    if (filterCategory !== 'all') {
      filtered = filtered.filter((task) => task.category === filterCategory);
    }
    return filtered;
  }, [tasks, searchQuery, filterStatus, filterPriority, filterDifficulty, filterCategory]);

  const handleDelete = useCallback(
    async (taskId) => {
      if (!window.confirm('Are you sure you want to abort and delete this mission?')) return;
      const previous = qc.getQueryData(queryKeys.tasks(userId, {}));
      qc.setQueryData(queryKeys.tasks(userId, {}), (old = []) =>
        old.filter((t) => t._id !== taskId)
      );
      try {
        await taskService.deleteTask(taskId);
        toast.success('Mission deleted');
        qc.invalidateQueries({ queryKey: queryKeys.stats(userId) });
        qc.invalidateQueries({ queryKey: ['calendar', userId] });
      } catch (error) {
        qc.setQueryData(queryKeys.tasks(userId, {}), previous);
        toast.error('Failed to delete mission');
      }
    },
    [qc, userId]
  );

  const handleDrop = useCallback(
    async (targetId) => {
      if (!draggedId || draggedId === targetId) return;
      const previous = [...tasks];
      const fromIndex = tasks.findIndex((t) => t._id === draggedId);
      const toIndex = tasks.findIndex((t) => t._id === targetId);
      if (fromIndex === -1 || toIndex === -1) return;

      const reordered = [...tasks];
      const [moved] = reordered.splice(fromIndex, 1);
      reordered.splice(toIndex, 0, moved);
      qc.setQueryData(queryKeys.tasks(userId, {}), reordered);
      setDraggedId(null);

      try {
        await taskService.reorderTasks(reordered.map((t) => t._id));
      } catch (_) {
        qc.setQueryData(queryKeys.tasks(userId, {}), previous);
        toast.error('Failed to save mission order');
      }
    },
    [draggedId, qc, tasks, userId]
  );

  const handleSetDailyBoss = useCallback(
    async (task) => {
      try {
        await bossService.selectBoss({
          taskId: task._id,
          bossName: `Overlord: ${task.title}`,
          difficulty: task.difficulty === 'epic' ? 'legendary' : task.difficulty === 'hard' ? 'epic' : 'hard',
        });
        toast.success("Selected as today's Daily Boss Battle!");
        qc.invalidateQueries({ queryKey: queryKeys.bossToday(userId) });
        setDetailTask(null);
      } catch (err) {
        toast.error(err.response?.data?.message || 'Could not assign Daily Boss');
      }
    },
    [qc, userId]
  );

  const categories = [
    { value: 'all', label: 'All Categories' },
    { value: 'personal', label: 'Personal' },
    { value: 'work', label: 'Work' },
    { value: 'study', label: 'Study' },
    { value: 'health', label: 'Health' },
    { value: 'fitness', label: 'Fitness' },
    { value: 'coding', label: 'Coding' },
    { value: 'reading', label: 'Reading' },
    { value: 'shopping', label: 'Shopping' },
    { value: 'finance', label: 'Finance' },
    { value: 'other', label: 'Other' },
  ];

  const priorities = [
    { value: 'all', label: 'All Priorities' },
    { value: 'low', label: 'Low' },
    { value: 'medium', label: 'Medium' },
    { value: 'high', label: 'High' },
    { value: 'urgent', label: 'Urgent' },
  ];

  const difficulties = [
    { value: 'all', label: 'All Difficulties' },
    { value: 'easy', label: 'Easy (10 XP)' },
    { value: 'medium', label: 'Medium (20 XP)' },
    { value: 'hard', label: 'Hard (35 XP)' },
    { value: 'epic', label: 'Epic (50 XP)' },
  ];

  const statuses = [
    { value: 'all', label: 'All Status' },
    { value: 'pending', label: 'Pending' },
    { value: 'completed', label: 'Completed' },
    { value: 'incomplete', label: 'Incomplete' },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold">My Missions</h1>
          <p className="text-sm text-text-muted">
            Instant optimistic completion, drag-and-drop ordering, and server-verified XP.
          </p>
        </div>
        <Button icon={FiPlus} onClick={() => { setEditingTask(null); setShowModal(true); }}>
          New Mission
        </Button>
      </div>

      <Card className="space-y-4">
        <Input
          icon={FiSearch}
          placeholder="Search missions by title, description, or tag..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <Select options={statuses} value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} />
          <Select options={difficulties} value={filterDifficulty} onChange={(e) => setFilterDifficulty(e.target.value)} />
          <Select options={priorities} value={filterPriority} onChange={(e) => setFilterPriority(e.target.value)} />
          <Select options={categories} value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} />
        </div>
      </Card>

      <div className="space-y-3">
        {isLoading && tasks.length === 0 ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 bg-card rounded-xl animate-pulse" />
            ))}
          </div>
        ) : filteredTasks.length === 0 ? (
          <Card>
            <p className="text-center text-text-muted py-10">
              {searchQuery || filterStatus !== 'all' || filterPriority !== 'all' || filterCategory !== 'all' || filterDifficulty !== 'all'
                ? 'No missions match your active filters'
                : 'No missions yet. Deploy your first mission!'}
            </p>
          </Card>
        ) : (
          filteredTasks.map((task) => (
            <MissionCard
              key={task._id}
              task={task}
              isPending={isTaskPending(task._id)}
              onToggle={toggleTaskStatus}
              onDetail={setDetailTask}
              onEdit={(t) => { setEditingTask(t); setShowModal(true); }}
              onDelete={handleDelete}
              onDragStart={setDraggedId}
              onDrop={handleDrop}
            />
          ))
        )}
      </div>

      <Modal
        isOpen={showModal}
        onClose={() => { setShowModal(false); setEditingTask(null); }}
        title={editingTask ? 'Edit Mission' : 'Deploy New Mission'}
        size="lg"
      >
        <TaskForm
          task={editingTask}
          selectedDate={editingTask?.selectedDate || format(new Date(), 'yyyy-MM-dd')}
          onSuccess={() => {
            setShowModal(false);
            setEditingTask(null);
            qc.invalidateQueries({ queryKey: queryKeys.tasksAllPrefix(userId) });
            qc.invalidateQueries({ queryKey: queryKeys.stats(userId) });
            toast.success(editingTask ? 'Mission updated' : 'Mission deployed');
          }}
          onCancel={() => { setShowModal(false); setEditingTask(null); }}
        />
      </Modal>

      <Modal
        isOpen={Boolean(detailTask)}
        onClose={() => setDetailTask(null)}
        title="Mission Briefing"
      >
        {detailTask && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xl font-extrabold">{detailTask.title}</h3>
              <Badge variant="info" size="md">
                +{detailTask.xpEarned || DIFFICULTY_XP[detailTask.difficulty] || 20} XP
              </Badge>
            </div>
            {detailTask.description && (
              <p className="text-sm text-text-muted">{detailTask.description}</p>
            )}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-surface">
                <p className="text-text-muted">Difficulty</p>
                <p className="font-bold capitalize">{detailTask.difficulty || 'medium'}</p>
              </div>
              <div className="p-3 rounded-xl bg-surface">
                <p className="text-text-muted">Skill Category</p>
                <p className="font-bold capitalize">{detailTask.category}</p>
              </div>
              <div className="p-3 rounded-xl bg-surface">
                <p className="text-text-muted">Deadline Date</p>
                <p className="font-bold">{formatTaskDate(detailTask.selectedDate)}</p>
              </div>
              <div className="p-3 rounded-xl bg-surface">
                <p className="text-text-muted">Status</p>
                <p className="font-bold capitalize">{detailTask.status}</p>
              </div>
            </div>
            {detailTask.checklist?.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-text-muted">Checklist Progress</p>
                {detailTask.checklist.map((c, idx) => (
                  <div key={idx} className="text-xs p-2 rounded-lg bg-surface flex items-center gap-2">
                    <span className={c.completed ? 'text-success' : 'text-text-muted'}>
                      {c.completed ? '✓' : '○'}
                    </span>
                    <span className={c.completed ? 'line-through text-text-muted' : ''}>{c.text}</span>
                  </div>
                ))}
              </div>
            )}
            {detailTask.notes && (
              <div className="p-3 rounded-xl bg-surface text-xs">
                <p className="text-text-muted mb-1">Notes</p>
                <p>{detailTask.notes}</p>
              </div>
            )}
            {detailTask.status !== 'completed' && (
              <Button
                className="w-full"
                icon={FiCrosshair}
                onClick={() => handleSetDailyBoss(detailTask)}
              >
                Designate as Today&apos;s Daily Boss Battle
              </Button>
            )}
          </div>
        )}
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

export default Tasks;
