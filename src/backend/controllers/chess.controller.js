const prisma = require('../config/prisma');

const getLessons = async (req, res) => {
  try {
    const { nivel } = req.query;
    const lessons = await prisma.lesson.findMany({
      where: nivel ? { nivel: nivel.toUpperCase() } : {},
      orderBy: { id: 'asc' },
    });
    return res.json(lessons);
  } catch (error) {
    return res.status(500).json({ message: 'Error al obtener lecciones', error: error.message });
  }
};

const createLesson = async (req, res) => {
  try {
    const { titulo, nivel, categoria, contenido, fen, jugadas } = req.body;

    if (!titulo || !contenido) {
      return res.status(400).json({ message: 'El título y el contenido son obligatorios' });
    }

    const lesson = await prisma.lesson.create({
      data: {
        titulo,
        nivel: nivel ? nivel.toUpperCase() : 'PRINCIPIANTE',
        categoria: categoria || 'APERTURA',
        contenido,
        ...(fen && { fen }),
        jugadas: Array.isArray(jugadas) ? jugadas : [],
      },
    });

    return res.status(201).json({ message: 'Lección creada en PostgreSQL', lesson });
  } catch (error) {
    return res.status(500).json({ message: 'Error al crear lección', error: error.message });
  }
};

const getExercises = async (req, res) => {
  try {
    const { nivel } = req.query;
    const exercises = await prisma.exercise.findMany({
      where: nivel ? { nivel: nivel.toUpperCase() } : {},
      orderBy: { id: 'asc' },
    });
    return res.json(exercises);
  } catch (error) {
    return res.status(500).json({ message: 'Error al obtener ejercicios', error: error.message });
  }
};

const createExercise = async (req, res) => {
  try {
    const { titulo, nivel, fen, solucionUci, pista } = req.body;

    if (!titulo || !nivel || !fen || !Array.isArray(solucionUci) || solucionUci.length === 0) {
      return res.status(400).json({ message: 'titulo, nivel, fen y solucionUci son obligatorios' });
    }

    const exercise = await prisma.exercise.create({
      data: {
        titulo,
        nivel: nivel.toUpperCase(),
        fen,
        solucionUci,
        pista: pista || null,
      },
    });

    return res.status(201).json({ message: 'Ejercicio creado en PostgreSQL', exercise });
  } catch (error) {
    return res.status(500).json({ message: 'Error al crear ejercicio', error: error.message });
  }
};

const verifyExercise = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { moves } = req.body;

    const exercise = await prisma.exercise.findUnique({ where: { id } });
    if (!exercise) {
      return res.status(404).json({ message: 'Ejercicio no encontrado' });
    }

    const userMoves = Array.isArray(moves) ? moves : [moves];
    const isCorrect =
      userMoves.length === exercise.solucionUci.length &&
      userMoves.every((move, idx) => move === exercise.solucionUci[idx]);

    return res.json({
      correct: isCorrect,
      message: isCorrect ? '¡Solución correcta!' : 'Movimiento incorrecto, inténtalo de nuevo',
      pista: isCorrect ? null : exercise.pista,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Error al validar ejercicio', error: error.message });
  }
};

module.exports = {
  getLessons,
  createLesson,
  getExercises,
  createExercise,
  verifyExercise,
};