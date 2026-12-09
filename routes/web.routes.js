const express = require('express');
const router = express.Router();
const pool = require('../config/pg'); // Подключение к Postgres

// 1. Главная страница - загружаем тесты из БД
router.get('/', async (req, res, next) => {
    try {
        // Берем все тесты из таблицы "Tests", сортируя по дате создания
        const result = await pool.query('SELECT * FROM "Tests" ORDER BY "createdAt" DESC');
        const items = result.rows;
        
        res.render('index', { items });
    } catch (err) {
        console.error('Ошибка загрузки тестов из Postgres:', err.message);
        next(err); // Отправит на страницу 500
    }
});

// 2. Страница добавления (форма)
router.get('/add', (req, res) => {
    res.render('add');
});

// 3. Обработка формы - сохраняем в БД
router.post('/add', async (req, res, next) => {
    try {
        const { title, difficulty } = req.body;
        
        // Так как в EJS-форме мы не создаем вопросы, отправляем пустой массив
        const questions = JSON.stringify([]); 
        
        await pool.query(
            `INSERT INTO "Tests" 
            (title, topic, questions, difficulty, "generatedByAI", "createdAt", "updatedAt") 
            VALUES ($1, $2, $3, $4, $5, NOW(), NOW())`,
            [title, title, questions, difficulty, false]
        );
        
        res.redirect('/');
    } catch (err) {
        console.error('Ошибка при добавлении теста в Postgres:', err.message);
        next(err);
    }
});

// 4. Детальная страница
router.get('/item/:id', async (req, res, next) => {
    try {
        const result = await pool.query('SELECT * FROM "Tests" WHERE id = $1', [req.params.id]);
        const item = result.rows[0];
        
        if (!item) return res.status(404).render('404');
        
        res.render('item', { item });
    } catch (err) {
        next(err);
    }
});

module.exports = router;