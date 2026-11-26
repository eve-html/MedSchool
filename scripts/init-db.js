const fs = require('fs');
const path = require('path');
const pool = require('../src/config/database');

async function initDatabase() {
  try {
    console.log('Начинаем инициализацию базы данных...\n');

    // Читаем SQL-файл
    const sqlFile = path.join(__dirname, '..', 'db', 'init.sql');
    const sql = fs.readFileSync(sqlFile, 'utf8');

    // Выполняем SQL
    await pool.query(sql);

    console.log('Таблицы успешно созданы!');
    console.log('Тестовые данные загружены!\n');

    // Проверяем результат
    const topicsCount = await pool.query('SELECT COUNT(*) FROM topics');
    const tasksCount = await pool.query('SELECT COUNT(*) FROM tasks');

    console.log(`Тем: ${topicsCount.rows[0].count}`);
    console.log(`Задач: ${tasksCount.rows[0].count}`);
    console.log('\nБаза данных готова к работе!');

    process.exit(0);
  } catch (err) {
    console.error('Ошибка при инициализации БД:', err.message);
    process.exit(1);
  }
}

initDatabase();