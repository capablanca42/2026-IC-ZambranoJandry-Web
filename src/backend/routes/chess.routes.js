const express = require('express');
const router = express.Router();
const {
  getLessons,
  createLesson,
  getExercises,
  createExercise,
  verifyExercise,
} = require('../controllers/chess.controller');
const { verifyToken, requireRole } = require('../middlewares/auth.middleware');

router.get('/lessons', verifyToken, getLessons);
router.post('/lessons', verifyToken, requireRole('TEACHER', 'ADMIN'), createLesson);

router.get('/exercises', verifyToken, getExercises);
router.post('/exercises', verifyToken, requireRole('TEACHER', 'ADMIN'), createExercise);
router.post('/exercises/:id/verify', verifyToken, verifyExercise);

module.exports = router;