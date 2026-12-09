import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { FiX } from 'react-icons/fi';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { taskService } from '../services/taskService';
import Input from './ui/Input';
import Select from './ui/Select';
import Button from './ui/Button';
import Badge from './ui/Badge';

const formatDateValue = (value) => {
  if (!value) return format(new Date(), 'yyyy-MM-dd');
  if (value instanceof Date) return format(value, 'yyyy-MM-dd');
  if (typeof value === 'string' && value.includes('T')) return value.split('T')[0];
  return value;
};

const TaskForm = ({ selectedDate, onSuccess, onCancel, task = null }) => {
  const { register, handleSubmit } = useForm({
    defaultValues: task
      ? { ...task, selectedDate: formatDateValue(task.selectedDate) }
      : {
          title: '',
          description: '',
          selectedDate: formatDateValue(selectedDate),
          priority: 'medium',
          category: 'personal',
          startTime: '',
          endTime: '',
          estimatedTime: 0,
          repeat: 'none',
        },
  });

  const [checklist, setChecklist] = useState(task?.checklist || []);
  const [tags, setTags] = useState(task?.tags || []);
  const [newTag, setNewTag] = useState('');
  const [newChecklistItem, setNewChecklistItem] = useState('');
  const [loading, setLoading] = useState(false);

  const categories = [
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
    { value: 'low', label: 'Low' },
    { value: 'medium', label: 'Medium' },
    { value: 'high', label: 'High' },
    { value: 'urgent', label: 'Urgent' },
  ];

  const repeats = [
    { value: 'none', label: 'No Repeat' },
    { value: 'daily', label: 'Daily' },
    { value: 'weekly', label: 'Weekly' },
    { value: 'monthly', label: 'Monthly' },
  ];

  const addTag = () => {
    if (newTag.trim() && !tags.includes(newTag.trim())) {
      setTags([...tags, newTag.trim()]);
      setNewTag('');
    }
  };

  const removeTag = (tagToRemove) => {
    setTags(tags.filter((tag) => tag !== tagToRemove));
  };

  const addChecklistItem = () => {
    if (newChecklistItem.trim()) {
      setChecklist([...checklist, { text: newChecklistItem.trim(), completed: false }]);
      setNewChecklistItem('');
    }
  };

  const removeChecklistItem = (index) => {
    setChecklist(checklist.filter((_, i) => i !== index));
  };

  const toggleChecklistItem = (index) => {
    const updated = [...checklist];
    updated[index].completed = !updated[index].completed;
    setChecklist(updated);
  };

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      const taskData = {
        ...data,
        selectedDate: formatDateValue(data.selectedDate || selectedDate),
        estimatedTime: Number(data.estimatedTime) || 0,
        checklist,
        tags,
      };

      if (task) {
        await taskService.updateTask(task._id, taskData);
      } else {
        await taskService.createTask(taskData);
      }
      onSuccess();
    } catch (error) {
      console.error('Error saving task:', error);
      toast.error(error.response?.data?.message || 'Failed to save task');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <Input
        label="Title"
        placeholder="Task title"
        {...register('title', { required: true })}
      />

      <div>
        <label className="block text-sm font-medium text-gray-300 mb-1">
          Description
        </label>
        <textarea
          {...register('description')}
          placeholder="Task description"
          rows={3}
          className="w-full px-4 py-2.5 bg-card border border-white/10 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all duration-200"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Select
          label="Priority"
          options={priorities}
          {...register('priority')}
        />
        <Select
          label="Category"
          options={categories}
          {...register('category')}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Input
          label="Start Time"
          type="time"
          {...register('startTime')}
        />
        <Input
          label="End Time"
          type="time"
          {...register('endTime')}
        />
      </div>

      <Input
        label="Estimated Time (minutes)"
        type="number"
        min={0}
        {...register('estimatedTime')}
      />

      <Select
        label="Repeat"
        options={repeats}
        {...register('repeat')}
      />

      {/* Tags */}
      <div className="space-y-2">
        <label className="block text-sm font-medium text-gray-300">Tags</label>
        <div className="flex gap-2">
          <Input
            placeholder="Add tag"
            value={newTag}
            onChange={(e) => setNewTag(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
            className="flex-1"
          />
          <Button type="button" variant="secondary" onClick={addTag}>
            Add
          </Button>
        </div>
        <div className="flex flex-wrap gap-2">
          {tags.map((tag) => (
            <Badge key={tag} variant="default">
              {tag}
              <button
                type="button"
                onClick={() => removeTag(tag)}
                className="ml-1 hover:text-danger"
              >
                <FiX className="w-3 h-3" />
              </button>
            </Badge>
          ))}
        </div>
      </div>

      {/* Checklist */}
      <div className="space-y-2">
        <label className="block text-sm font-medium text-gray-300">Checklist</label>
        <div className="flex gap-2">
          <Input
            placeholder="Add checklist item"
            value={newChecklistItem}
            onChange={(e) => setNewChecklistItem(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addChecklistItem())}
            className="flex-1"
          />
          <Button type="button" variant="secondary" onClick={addChecklistItem}>
            Add
          </Button>
        </div>
        <div className="space-y-1">
          {checklist.map((item, index) => (
            <div
              key={index}
              className="flex items-center gap-2 p-2 bg-card/50 rounded-lg"
            >
              <input
                type="checkbox"
                checked={item.completed}
                onChange={() => toggleChecklistItem(index)}
                className="w-4 h-4 rounded"
              />
              <span className={`flex-1 ${item.completed ? 'line-through text-gray-400' : ''}`}>
                {item.text}
              </span>
              <button
                type="button"
                onClick={() => removeChecklistItem(index)}
                className="text-gray-400 hover:text-danger"
              >
                <FiX className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="flex gap-3 pt-4">
        <Button type="submit" className="flex-1" loading={loading}>
          {task ? 'Update Task' : 'Create Task'}
        </Button>
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
};

export default TaskForm;
