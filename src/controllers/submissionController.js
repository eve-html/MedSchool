const pool = require('../config/database');

exports.getMySubmissions = async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Получаем историю отправок пользователя с названиями задач
    const result = await pool.query(`
      SELECT 
        s.id,
        s.task_id,
        t.title AS task_title,
        t.type AS task_type,
        s.status,
        s.score,
        s.submitted_at
      FROM submissions s
      JOIN tasks t ON s.task_id = t.id
      WHERE s.user_id = $1
      ORDER BY s.submitted_at DESC
      LIMIT 50
    `, [userId]);
    
    res.json(result.rows);
  } catch (err) {
    console.error('Get submissions error:', err);
    res.status(500).json({ error: 'Ошибка сервера при получении истории' });
  }
};