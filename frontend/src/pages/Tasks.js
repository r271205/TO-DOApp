import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { FiSearch, FiPlus, FiEdit2, FiTrash2, FiCheck } from 'react-icons/fi';
import { taskService } from '../services/taskService';
import { useAuth } from '../context/AuthContext';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import Modal from '../components/ui/Modal';
import TaskForm from '../components/TaskForm';
import ProgressBar from '../components/ui/ProgressBar';
import toast from 'react-hot-toast';
import confetti from 'canvas-confetti';
import { format } from 'date-fns';

const formatTaskDate = (dateValue) => {
  if (!dateValue) return '';
  if (typeof dateValue === 'string' && /^\d{4}-\d{2}-\d{2}/.test(dateValue)) {
    const [y, m, d] = dateValue.slice(0, 10).split('-').map(Number);
    return format(new Date(y, m - 1, d), 'MMM d, yyyy');
  }
  return format(new Date(dateValue), 'MMM d, yyyy');
};

const Tasks = () => {
  const { updateUser } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [filteredTasks, setFilteredTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');

  useEffect(() => {
    fetchTasks();
  }, []);

  const filterTasks = useCallback(() => {
    let filtered = [...tasks];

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

    if (filterCategory !== 'all') {
      filtered = filtered.filter((task) => task.category === filterCategory);
    }

    setFilteredTasks(filtered);
  }, [tasks, searchQuery, filterStatus, filterPriority, filterCategory]);

  useEffect(() => {
    filterTasks();
  }, [filterTasks]);

  const fetchTasks = async () => {
    try {
      const response = await taskService.getTasks();
      setTasks(response.data.tasks);
    } catch (error) {
      toast.error('Failed to fetch tasks');
    } finally {
      setLoading(false);
    }
  };

  const handleComplete = async (task) => {
    try {
      const response = await taskService.completeTask(task._id);
      if (response.data.user) {
        updateUser(response.data.user);
      }
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.7 },
      });
      toast.success('Task completed! +XP earned');
      fetchTasks();
    } catch (error) {
      toast.error('Failed to complete task');
    }
  };

  const handleIncomplete = async (task) => {
    try {
      const response = await taskService.markIncomplete(task._id);
      if (response.data.user) {
        updateUser(response.data.user);
      }
      toast.success('Task marked as incomplete');
      fetchTasks();
    } catch (error) {
      toast.error('Failed to update task');
    }
  };

  const handleDelete = async (taskId) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    try {
      await taskService.deleteTask(taskId);
      toast.success('Task deleted');
      fetchTasks();
    } catch (error) {
      toast.error('Failed to delete task');
    }
  };

  const handleEdit = (task) => {
    setEditingTask(task);
    setShowModal(true);
  };

  const handleCreate = () => {
    setEditingTask(null);
    setShowModal(true);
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
      transition={{ duration: 0.5 }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-3xl font-bold">Tasks</h1>
        <Button icon={FiPlus} onClick={handleCreate}>
          Add Task
        </Button>
      </div>

      {/* Search and Filters */}
      <Card className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <Input
              icon={FiSearch}
              placeholder="Search tasks..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Select
            options={statuses}
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          />
          <Select
            options={priorities}
            value={filterPriority}
            onChange={(e) => setFilterPriority(e.target.value)}
          />
          <Select
            options={categories}
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
          />
        </div>
      </Card>

      {/* Task List */}
      <div className="space-y-3">
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-24 bg-card rounded-xl animate-pulse" />
            ))}
          </div>
        ) : filteredTasks.length === 0 ? (
          <Card>
            <p className="text-center text-gray-400 py-8">
              {searchQuery || filterStatus !== 'all' || filterPriority !== 'all' || filterCategory !== 'all'
                ? 'No tasks match your filters'
                : 'No tasks yet. Create your first task!'}
            </p>
          </Card>
        ) : (
          filteredTasks.map((task) => (
            <motion.div
              key={task._id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`p-4 rounded-xl border transition-all duration-200 ${
                task.status === 'completed'
                  ? 'bg-success/10 border-success/30'
                  : task.status === 'incomplete'
                  ? 'bg-danger/10 border-danger/30'
                  : 'glass hover:shadow-lg hover:shadow-primary/10'
              }`}
            >
              <div className="flex items-start gap-4">
                {/* Checkbox */}
                <button
                  onClick={() =>
                    task.status === 'completed'
                      ? handleIncomplete(task)
                      : handleComplete(task)
                  }
                  className={`mt-1 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${
                    task.status === 'completed'
                      ? 'bg-success border-success text-white'
                      : 'border-gray-400 hover:border-primary'
                  }`}
                >
                  {task.status === 'completed' && <FiCheck className="w-4 h-4" />}
                </button>

                {/* Task Content */}
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3
                      className={`font-semibold ${
                        task.status === 'completed' ? 'line-through text-gray-400' : ''
                      }`}
                    >
                      {task.title}
                    </h3>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <Badge variant={getPriorityColor(task.priority)} size="sm">
                        {task.priority}
                      </Badge>
                      <button
                        onClick={() => handleEdit(task)}
                        className="p-2 text-gray-400 hover:text-primary hover:bg-white/10 rounded-lg transition-colors"
                      >
                        <FiEdit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(task._id)}
                        className="p-2 text-gray-400 hover:text-danger hover:bg-white/10 rounded-lg transition-colors"
                      >
                        <FiTrash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {task.description && (
                    <p className="text-sm text-gray-400 line-clamp-2">{task.description}</p>
                  )}

                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="text-gray-400">
                      {formatTaskDate(task.selectedDate)}
                    </span>
                    {task.startTime && task.endTime && (
                      <span className="text-gray-400">
                        • {task.startTime} - {task.endTime}
                      </span>
                    )}
                    <Badge variant="secondary" size="sm">
                      {task.category}
                    </Badge>
                  </div>

                  {/* Tags */}
                  {task.tags && task.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {task.tags.map((tag) => (
                        <Badge key={tag} variant="default" size="sm">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  )}

                  {/* Checklist Progress */}
                  {task.checklist && task.checklist.length > 0 && (
                    <div className="space-y-1">
                      <ProgressBar
                        value={task.checklist.filter((c) => c.completed).length}
                        max={task.checklist.length}
                        size="sm"
                      />
                      <p className="text-xs text-gray-400">
                        {task.checklist.filter((c) => c.completed).length}/{task.checklist.length} items
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          ))
        )}
      </div>

      <Modal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          setEditingTask(null);
        }}
        title={editingTask ? 'Edit Task' : 'Create Task'}
        size="lg"
      >
        <TaskForm
          task={editingTask}
          selectedDate={editingTask?.selectedDate || format(new Date(), 'yyyy-MM-dd')}
          onSuccess={() => {
            setShowModal(false);
            setEditingTask(null);
            fetchTasks();
            toast.success(editingTask ? 'Task updated' : 'Task created');
          }}
          onCancel={() => {
            setShowModal(false);
            setEditingTask(null);
          }}
        />
      </Modal>
    </motion.div>
  );
};

export default Tasks;
