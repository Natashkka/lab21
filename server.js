require('dotenv').config();
const express = require('express');
const cors = require('cors');

const http = require('http');
const { Server } = require('socket.io');

const app = express();

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

app.set('view engine', 'ejs');
app.set('views', './views');

app.use(cors());
app.use(express.json());


const authMiddleware = require('./middleware/auth');

const testsRoutes = require('./routes/tests.routes');
app.use('/tests', testsRoutes);

const authRoutes = require('./routes/auth');
app.use('/auth', authRoutes); 

const { Message, sequelize } = require('./models');

const testsController = require('./controllers/tests.controller');
app.post('/generate', authMiddleware, testsController.generateTest);
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: `Маршрут ${req.method} ${req.url} не найден`
    });
});

app.use((err, req, res, next) => {
    console.error('Ошибка сервера:', err);
    res.status(500).json({
        success: false,
        message: 'Внутренняя ошибка сервера',
        error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
});

io.on('connection', (socket) => {
  const userEmail = socket.handshake.auth.email || 'Гость';
  console.log('User connected:', userEmail);

  socket.currentRoom = 'general';

  socket.on('join room', async (room) => {
    if (socket.currentRoom === room) {
        return; 
    }

    socket.leave(socket.currentRoom);
    socket.currentRoom = room;
    socket.join(room);
    
   socket.to(room).emit('user connected', userEmail);

    try {
      const history = await Message.findAll({
  where: { room },
  order: [['createdAt', 'ASC']],
  limit: 50
});

socket.emit('chat history', history);
    } catch (err) {
      console.error('Ошибка загрузки истории:', err);
    }
});

  socket.on('chat message', async (data) => {
    io.to(data.room).emit('chat message', data); 
    
    try {
      await Message.create({
        room: data.room,
        author: data.author,
        text: data.text
      });
    } catch (err) {
      console.error('Ошибка сохранения сообщения:', err);
    }
  });

  socket.on('typing', (data) => {
    socket.broadcast.to(data.room).emit('typing', data.email);
  });

  socket.on('stop typing', (data) => {
    socket.broadcast.to(data.room).emit('stop typing');
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', userEmail);
    socket.to(socket.currentRoom).emit('user disconnected', userEmail);
  });
});

const PORT = process.env.PORT || 3000;

const startServer = async () => {
  try {
    await sequelize.authenticate();
    console.log('PostgreSQL connected successfully!');

    await sequelize.sync(); 
    
    server.listen(PORT, () => {
      console.log(`Сервер запущен на http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Ошибка подключения к PostgreSQL:', err);
  }
};

startServer();