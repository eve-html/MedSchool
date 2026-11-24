const pool = require('../config/database');
const taskChecker = require('../services/taskChecker');

exports.getAllTasks = async (req, res) => {
  try {
    const { type, topic, difficulty } = req.query;
    
    let query = `
      SELECT t.id, t.title, t.type, t.difficulty, t.max_rating, 
             top.name as topic_name
      FROM tasks t
      LEFT JOIN topics top ON t.topic_id = top.id
      WHERE 1=1
    `;
    const params = [];

    if (type) {
      params.push(type);
      query += ` AND t.type = $${params.length}`;
    }
    if (topic) {
      params.push(topic);
      query += ` AND t.topic_id = $${params.length}`;
    }
    if (difficulty) {
      params.push(difficulty);
      query += ` AND t.difficulty = $${params.length}`;
    }

    query += ' ORDER BY t.difficulty ASC';

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error('Get tasks error:', err);
    res.status(500).json({ error: 'Ошибка получения задач' });
  }
};

exports.getTaskById = async (req, res) => {
  try {
    const { id } = req.params;

    const taskResult = await pool.query(
      `SELECT t.*, top.name as topic_name 
       FROM tasks t 
       LEFT JOIN topics top ON t.topic_id = top.id 
       WHERE t.id = $1`,
      [id]
    );

    if (taskResult.rows.length === 0) {
      return res.status(404).json({ error: 'Задача не найдена' });
    }

    const task = taskResult.rows[0];

    // В зависимости от типа — подтягиваем данные
    if (task.type === 'diagnostic') {
      const casesResult = await pool.query(
        'SELECT id, patient_data FROM diagnostic_cases WHERE task_id = $1',
        [id]
      );
      task.cases = casesResult.rows;
    } else if (task.type === 'tactics') {
      const stepsResult = await pool.query(
        `SELECT id, step_order, action_description 
         FROM tactics_steps 
         WHERE task_id = $1 
         ORDER BY step_order ASC`,
        [id]
      );
      task.steps = stepsResult.rows;
    }

    res.json(task);
  } catch (err) {
    console.error('Get task error:', err);
    res.status(500).json({ error: 'Ошибка получения задачи' });
  }
};

exports.submitSolution = async (req, res) => {
  try {
    const { id: taskId } = req.params;
    const userId = req.user.id;
    const { answer } = req.body;

    if (!answer) {
      return res.status(400).json({ error: 'Ответ не предоставлен' });
    }

    // Получаем задачу
    const taskResult = await pool.query(
      'SELECT * FROM tasks WHERE id = $1',
      [taskId]
    );

    if (taskResult.rows.length === 0) {
      return res.status(404).json({ error: 'Задача не найдена' });
    }

    const task = taskResult.rows[0];

    // Проверяем ответ
    const checkResult = await taskChecker.check(task, answer);

    // Сохраняем submission
    await pool.query(
      `INSERT INTO submissions (user_id, task_id, answer, status, score) 
       VALUES ($1, $2, $3, $4, $5)`,
      [userId, taskId, JSON.stringify(answer), checkResult.status, checkResult.score]
    );

    // Если ответ принят — начисляем рейтинг
    if (checkResult.status === 'accepted') {
      await pool.query(
        'UPDATE users SET rating = rating + $1 WHERE id = $2',
        [checkResult.score, userId]
      );
    }

    res.json({
      status: checkResult.status,
      score: checkResult.score,
      explanation: checkResult.explanation
    });
  } catch (err) {
    console.error('Submit error:', err);
    res.status(500).json({ error: 'Ошибка отправки решения' });
  }
};