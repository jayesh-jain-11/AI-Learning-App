import express from 'express';
import {
    getFlashCards,
    getAllFlashCardSets,
    reviewFlashcard,
    toggleStarFlashcard,
    deleteFlashcard
} from '../controllers/flashcardController.js';
import protect from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

router.get('/', getAllFlashCardSets);
router.get('/:documentId', getFlashCards);
router.post('/:cardId/review', reviewFlashcard);
router.put('/:cardId/star', toggleStarFlashcard);
router.delete('/:id', deleteFlashcard);

export default router;
