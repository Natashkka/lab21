const pool = require('../config/pg');

module.exports = async (req, res, next) => {
    const method = req.method;
    const url = req.originalUrl;
    const time = new Date().toLocaleString('ru-RU');

    // Вывод в консоль (как требует методичка)
    console.log(`[LOG] ${time} | ${method} ${url}`);

    // Запись в БД Postgres (требование для четного варианта)
    try {
        await pool.query(
            'INSERT INTO request_logs (method, url) VALUES ($1, $2)',
            [method, url]
        );
        next(); // Все ок, передаем управление дальше
    } catch (err) {
        console.error('Ошибка записи лога в Postgres:', err.message);
        next(err); // Передаем ошибку в обработчик 500
    }
};