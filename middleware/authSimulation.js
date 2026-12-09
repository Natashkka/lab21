module.exports = (req, res, next) => {
    // По методичке: проверяем query-параметр auth=1
    if (req.query.auth === '1') {
        req.user = { name: 'Авторизованный_ИИ' };
    } else {
        req.user = { name: 'Гость' };
    }

    // Делаем пользователя доступным в шаблонах EJS
    res.locals.user = req.user;
    next();
};