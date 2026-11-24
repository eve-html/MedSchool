const express = require('express');
const router = express.Router();
const submissionController = require('../controllers/submissionController');
const authMiddleware = require('../middlewares/auth');

// Получение истории решений текущего пользователя
router.get('/my', authMiddleware, submissionController.getMySubmissions);

module.exports = router;