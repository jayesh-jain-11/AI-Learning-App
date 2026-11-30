import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import errorHandler from './middleware/errorHandler.js';
import connectDB from './config/db.js';
import aiRoutes from './routes/aiRoutes.js';
import authRoutes from './routes/authRoutes.js';
import documentRoutes from './routes/documentRoutes.js';
import flashcardRoutes from './routes/flashcardRoutes.js';
import quizRoutes from './routes/quizRoutes.js';
import progreesRoutes from './routes/progressRoutes.js';

//ES6 module __dirname alternative
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

//Initialize
const app = express();

//connect to MongoDB
connectDB();

//Middleware to handle CORS
app.use(
  cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-type', 'Authorization'],
    credentials: true,
  }),
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

//Static folders to upload
app.use('/upload', express.static(path.join(__dirname, 'uploads')));

//Routes
app.use('/api/auth', authRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/flashcards', flashcardRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/quizzes', quizRoutes);
app.use('/api/progress', progreesRoutes);

app.use(errorHandler);

//404 error handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Route not found',
    statuscode: 404,
  });
});

//start server
const PORT = process.env.PORT || 8080;

app.listen(PORT, () => {
  console.log(`Server running at ${process.env.NODE_ENV} mode no port ${PORT}`);
});

process.on('unhandledRejection', (err) => {
  console.error(`Error : ${err.message}`);
  process.exit(1);
});
