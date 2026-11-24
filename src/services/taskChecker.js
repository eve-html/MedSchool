const pool = require('../config/database');

class TaskChecker {
  async check(task, answer) {
    switch (task.type) {
      case 'diagnostic':
        return this.checkDiagnostic(task.id, answer);
      case 'tactics':
        return this.checkTactics(task.id, answer);
      default:
        return { status: 'error', score: 0, explanation: 'Неизвестный тип задачи' };
    }
  }

  async checkDiagnostic(taskId, answer) {
    // answer = { caseId: 1, diagnosis: "Инфаркт миокарда" }
    const caseResult = await pool.query(
      'SELECT correct_diagnosis, explanation FROM diagnostic_cases WHERE id = $1 AND task_id = $2',
      [answer.caseId, taskId]
    );

    if (caseResult.rows.length === 0) {
      return { status: 'error', score: 0, explanation: 'Кейс не найден' };
    }

    const correct = caseResult.rows[0].correct_diagnosis.toLowerCase().trim();
    const userAnswer = (answer.diagnosis || '').toLowerCase().trim();

    // Простая проверка: полное совпадение или вхождение подстроки
    const isCorrect = correct === userAnswer || correct.includes(userAnswer) || userAnswer.includes(correct);

    if (isCorrect) {
      return {
        status: 'accepted',
        score: 100,
        explanation: `Верно! ${caseResult.rows[0].explanation}`
      };
    }

    return {
      status: 'wrong_answer',
      score: 0,
      explanation: `Неверно. Правильный диагноз: ${caseResult.rows[0].correct_diagnosis}`
    };
  }

  async checkTactics(taskId, answer) {
    // answer = { steps: ["Оценить витальные функции", "Каптоприл 25 мг под язык", ...] }
    const stepsResult = await pool.query(
      `SELECT step_order, correct_action, is_critical 
       FROM tactics_steps 
       WHERE task_id = $1 
       ORDER BY step_order ASC`,
      [taskId]
    );

    const expectedSteps = stepsResult.rows;
    const userSteps = answer.steps || [];

    let correctCount = 0;
    let criticalFailed = false;

    for (let i = 0; i < expectedSteps.length; i++) {
      const expected = expectedSteps[i].correct_action.toLowerCase().trim();
      const user = (userSteps[i] || '').toLowerCase().trim();

      if (expected === user || expected.includes(user) || user.includes(expected)) {
        correctCount++;
      } else if (expectedSteps[i].is_critical) {
        criticalFailed = true;
      }
    }

    const score = Math.round((correctCount / expectedSteps.length) * 100);

    if (criticalFailed) {
      return {
        status: 'wrong_answer',
        score: 0,
        explanation: 'Пропущен критически важный шаг'
      };
    }

    if (score === 100) {
      return {
        status: 'accepted',
        score,
        explanation: 'Все шаги выполнены верно!'
      };
    }

    return {
      status: 'partial',
      score,
      explanation: `Правильных шагов: ${correctCount} из ${expectedSteps.length}`
    };
  }
}

module.exports = new TaskChecker();