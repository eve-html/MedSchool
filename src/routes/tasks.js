const express = require('express');
const router = express.Router();
const taskController = require('../controllers/taskController');
const authMiddleware = require('../middlewares/auth');

// Публичные эндпоинты
router.get('/', taskController.getAllTasks);
router.get('/:id', taskController.getTaskById);

// Защищённые
router.post('/:id/submit', authMiddleware, taskController.submitSolution);

module.exports = router;