import React, { useState, useEffect, useCallback } from 'react';
import Calendar from 'react-calendar';
import 'react-calendar/dist/Calendar.css';
import { motion } from 'framer-motion';
import { FiPlus, FiFilter } from 'react-icons/fi';
import { taskService } from '../services/taskService';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import TaskForm from '../components/TaskForm';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const CalendarPage = () => {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [activeMonthDate, setActiveMonthDate] = useState(new Date());
  const [tasks, setTasks] = useState([]);
  const [calendarData, setCalendarData] = useState({});
  const [showModal, setShowModal] = useState(false);
  const [showFilter, setShowFilter] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const fetchTasks = useCallback(async () => {
    try {
      const params = {
        date: format(selectedDate, 'yyyy-MM-dd'),
      };
      if (statusFilter !== 'all') {
        params.status = statusFilter;
      }
      const response = await taskService.getTasks(params);
      setTasks(response.data.tasks);
    } catch (error) {
      toast.error('Failed to fetch tasks');
    } finally {
      setLoading(false);
    }
  }, [selectedDate, statusFilter]);

  const fetchCalendarData = useCallback(async (dateForMonth = activeMonthDate) => {
    try {
      const response = await taskService.getCalendarData({
        month: dateForMonth.getMonth() + 1,
        year: dateForMonth.getFullYear(),
      });
      setCalendarData(response.data.calendarData);
    } catch (error) {
      console.error('Error fetching calendar data:', error);
    }
  }, [activeMonthDate]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  useEffect(() => {
    fetchCalendarData();
  }, [fetchCalendarData]);

  const getTileContent = ({ date, view }) => {
    if (view !== 'month') return null;
    const dateKey = format(date, 'yyyy-MM-dd');
    const data = calendarData[dateKey];
    if (!data || data.total === 0) return null;

    const completionRate = Math.round((data.completed / data.total) * 100);
    let colorClass = 'bg-yellow-500';
    if (completionRate === 100) colorClass = 'bg-success';
    else if (completionRate >= 50) colorClass = 'bg-primary';
    else if (data.overdue > 0) colorClass = 'bg-danger';

    return (
      <div className="flex items-center justify-center mt-1">
        <div className={`w-2 h-2 rounded-full ${colorClass}`} />
      </div>
    );
  };

  const getTileClassName = ({ date, view }) => {
    if (view !== 'month') return null;
    const today = new Date();
    if (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    ) {
      return 'bg-primary/20 text-primary font-bold rounded-full';
    }
    return '';
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="space-y-6"
    >
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Calendar</h1>
        <div className="flex gap-2">
          <Button variant="secondary" icon={FiFilter} onClick={() => setShowFilter((prev) => !prev)}>
            Filter
          </Button>
          <Button icon={FiPlus} onClick={() => setShowModal(true)}>
            Add Task
          </Button>
        </div>
      </div>

      {showFilter && (
        <div className="flex gap-2">
          {['all', 'pending', 'completed', 'incomplete'].map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 rounded-lg text-sm capitalize transition-colors ${
                statusFilter === status
                  ? 'bg-primary text-white'
                  : 'bg-card text-gray-400 hover:text-white'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Calendar */}
        <Card className="lg:col-span-2">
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
            className="w-full bg-transparent border-none"
            next2Label={null}
            prev2Label={null}
          />
        </Card>

        {/* Tasks for selected date */}
        <Card className="space-y-4">
          <h2 className="text-xl font-bold">
            {format(selectedDate, 'MMMM d, yyyy')}
          </h2>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {loading ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-16 bg-card/50 rounded-lg animate-pulse" />
                ))}
              </div>
            ) : tasks.length === 0 ? (
              <p className="text-gray-400 text-center py-8">No tasks for this date</p>
            ) : (
              tasks.map((task) => (
                <div
                  key={task._id}
                  className="p-4 bg-card/50 rounded-lg hover:bg-card transition-colors space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-medium">{task.title}</h3>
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
                  <p className="text-sm text-gray-400">{task.category}</p>
                  {task.checklist && task.checklist.length > 0 && (
                    <div className="text-xs text-gray-400">
                      {task.checklist.filter(c => c.completed).length}/{task.checklist.length} completed
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="Create Task"
        size="lg"
      >
        <TaskForm
          selectedDate={format(selectedDate, 'yyyy-MM-dd')}
          onSuccess={() => {
            setShowModal(false);
            fetchTasks();
            fetchCalendarData();
            toast.success('Task created successfully');
          }}
          onCancel={() => setShowModal(false)}
        />
      </Modal>
    </motion.div>
  );
};

export default CalendarPage;
