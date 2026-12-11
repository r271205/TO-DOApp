const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  getTasks,
  getTask,
  createTask,
  updateTask,
  reorderTasks,
  deleteTask,
  completeTask,
  markIncomplete,
  getCalendarData,
} = require('../controllers/taskController');

router.route('/')
  .get(protect, getTasks)
  .post(protect, createTask);

router.route('/reorder')
  .put(protect, reorderTasks);

router.route('/calendar')
  .get(protect, getCalendarData);

router.route('/:id')
  .get(protect, getTask)
  .put(protect, updateTask)
  .delete(protect, deleteTask);

router.route('/:id/complete')
  .put(protect, completeTask);

router.route('/:id/incomplete')
  .put(protect, markIncomplete);

module.exports = router;
