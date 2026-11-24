const pool = require('../config/database');

exports.getProfile = async (req, res) => {
  try {
    // req.user.id берется из middleware auth.js после проверки токена
    const userId = req.user.id;
    
    const result = await pool.query(
      'SELECT id, email, full_name, role, rating, level, created_at FROM users WHERE id = $1',
      [userId]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Get profile error:', err);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
};