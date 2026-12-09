const { Test, User, Question } = require('../models');

// GET /tests — все тесты
exports.getAllTests = async (req, res) => {
    try {
        const tests = await Test.findAll({
            include: [{ model: Question, as: 'questions' }]
        });
        res.json({ success: true, count: tests.length, data: tests });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

// GET /tests/:id — тест по ID
exports.getTestById = async (req, res) => {
    try {
        const test = await Test.findByPk(req.params.id, {
            include: [{ model: Question, as: 'questions' }]
        });

        if (!test) {
            return res.status(404).json({ success: false, message: 'Тест не найден' });
        }

        res.json({ success: true, data: test });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

// POST /tests — создать тест
exports.createTest = async (req, res) => {
    try {
        const { title, topic, questions, difficulty } = req.body;

        if (!title || !topic || !Array.isArray(questions) || !questions.length) {
            return res.status(400).json({ success: false, message: 'Заполните название, тему и вопросы' });
        }

        const test = await Test.create({
            title, topic, difficulty, generatedByAI: false
        });

        await Question.bulkCreate(questions.map(q => ({
            testId: test.id,
            question: q.question,
            options: q.options,
            correctAnswer: q.correctAnswer
        })));

        const result = await Test.findByPk(test.id, {
            include: [{ model: Question, as: 'questions' }]
        });

        res.status(201).json({ success: true, message: 'Тест создан', data: result });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

// PUT /tests/:id — обновить тест
exports.updateTest = async (req, res) => {
    try {
        const { title, topic, questions, status, difficulty } = req.body;
        const test = await Test.findByPk(req.params.id);

        if (!test) {
            return res.status(404).json({ success: false, message: 'Тест не найден' });
        }

        await test.update({ title, topic, status, difficulty });

        if (Array.isArray(questions)) {
            await Question.destroy({ where: { testId: test.id } });
            await Question.bulkCreate(questions.map(q => ({
                testId: test.id,
                question: q.question,
                options: q.options,
                correctAnswer: q.correctAnswer
            })));
        }

        const result = await Test.findByPk(test.id, {
            include: [{ model: Question, as: 'questions' }]
        });

        res.json({ success: true, message: 'Тест обновлён', data: result });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

// DELETE /tests/:id — удалить тест
exports.deleteTest = async (req, res) => {
    try {
        const test = await Test.findByPk(req.params.id);

        if (!test) {
            return res.status(404).json({ success: false, message: 'Тест не найден' });
        }

        await Question.destroy({ where: { testId: test.id } });
        await test.destroy();

        res.json({ success: true, message: 'Тест удалён' });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

// POST /generate — генерация теста через OpenRouter (бесплатно)
exports.generateTest = async (req, res) => {
    try {
        const { topic, questionCount = 3, difficulty = 'easy' } = req.body;

        if (!topic) {
            return res.status(400).json({ success: false, message: 'Укажите тему' });
        }

        if (questionCount < 1 || questionCount > 20) {
            return res.status(400).json({ success: false, message: 'Количество вопросов от 1 до 20' });
        }

        const user = await User.findByPk(req.user.id);

        if (!user) {
            return res.status(404).json({ success: false, message: 'Пользователь не найден' });
        }

        const today = new Date().toISOString().split('T')[0];

        if (user.lastGenerationDate !== today) {
            user.aiGenerationsToday = 0;
            user.lastGenerationDate = today;
        }

        if (user.role !== 'admin' && user.aiGenerationsToday >= 3) {
            return res.status(429).json({
                success: false,
                message: 'Лимит генераций исчерпан (3 в день). Попробуйте завтра'
            });
        }

        // --- ЗАПРОС К OPENROUTER (БЕСПЛАТНАЯ МОДЕЛЬ) ---
        const prompt = `Создай тест по теме: "${topic}". Сложность: ${difficulty}. Количество вопросов: ${questionCount}. 
        Верни СТРОГО JSON в формате: {"questions":[{"question":"Текст","options":["А","Б","В","Г"],"correctAnswer":0}]}. 
        correctAnswer - это индекс правильного ответа от 0 до 3. Все вопросы и ответы на русском языке.`;

        const aiResponse = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
                "HTTP-Referer": "http://localhost",
                "X-Title": "Lab21",
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                model: "openrouter/free",
                messages: [{ role: "user", content: prompt }],
                response_format: { type: "json_object" }
            })
        });

        if (!aiResponse.ok) {
            const errorText = await aiResponse.text();
            console.error('OpenRouter error:', errorText);
            return res.status(502).json({ success: false, message: 'Не удалось получить вопросы от ИИ' });
        }

        const aiData = await aiResponse.json();
        const parsed = JSON.parse(aiData.choices[0].message.content);
        const questions = parsed.questions;
        // --- КОНЕЦ ЗАПРОСА ---

        if (
            !Array.isArray(questions) ||
            questions.length !== Number(questionCount) ||
            questions.some(q =>
                !q.question ||
                !Array.isArray(q.options) ||
                q.options.length !== 4 ||
                !Number.isInteger(q.correctAnswer) ||
                q.correctAnswer < 0 ||
                q.correctAnswer > 3
            )
        ) {
            return res.status(502).json({
                success: false,
                message: 'ИИ вернул вопросы в неверном формате'
            });
        }

        const test = await Test.create({
            title: topic,
            topic,
            difficulty,
            generatedByAI: true
        });

        await Question.bulkCreate(questions.map(q => ({
            testId: test.id,
            question: q.question,
            options: q.options,
            correctAnswer: q.correctAnswer
        })));

        if (user.role !== 'admin') {
            user.aiGenerationsToday++;
        }

        user.lastGenerationDate = today;
        await user.save();

        const result = await Test.findByPk(test.id, {
            include: [{ model: Question, as: 'questions' }]
        });

        res.status(201).json({
            success: true,
            message: 'Тест сгенерирован',
            data: result,
            remainingToday: user.role === 'admin'
                ? 'unlimited'
                : 3 - user.aiGenerationsToday
        });

    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};