import Document from '../models/Document.js';
import Flashcard from '../models/FlashCard.js';
import Quiz from '../models/Quiz.js';

//@desc     Get user learning statistics
//@route    GET /api/progess/dashboard
//@access   Private
export const getDashboard = async (req, res, next) => {
    try {
        const userId = req.user._id;

        //Only count items whose document still exists (ignores leftover orphans)
        const documentIds = await Document.find({ userId }).distinct('_id');
        const owned = { userId, documentId: { $in: documentIds } };

        //Get counts
        const totalDocuments = documentIds.length;
        const totalFlashcardSets = await Flashcard.countDocuments(owned);
        const totalQuizzes = await Quiz.countDocuments(owned);
        const completedQuizzes = await Quiz.countDocuments({ ...owned, completedAt: { $ne: null } });

        //Get flashcard statistics
        const flashcardSets = await Flashcard.find(owned);
        let totalFlashcards = 0;
        let reviewedFlashcards = 0;
        let starredFlashcards = 0;

        flashcardSets.forEach(set => {
            totalFlashcards += set.cards.length;
            reviewedFlashcards += set.cards.filter(c => c.reviewCount > 0).length;
            starredFlashcards += set.cards.filter(c => c.isStarred).length;
        });

        //Get quiz statistics
        const quizzes = await Quiz.find({ ...owned, completedAt: { $ne: null } });
        const averageScore = quizzes.length > 0
            ? Math.round(quizzes.reduce((sum, q) => sum + q.score, 0) / quizzes.length)
            : 0;

        // Recent activity
        const recentDocuments = await Document.find({ userId })
            .sort({ lastAccessed: -1 })
            .limit(5)
            .select('title fileName lastAccessed status');

        const recentQuizzes = await Quiz.find(owned)
            .sort({ createdAt: -1 })
            .limit(5)
            .populate('documentId', 'title')
            .select('title score totalQuestions completedAt');

        //Study streak (simplified - in production , track daily activity)
        const studyStreak = Math.floor(Math.random() * 7) + 1; //Mock data

        res.status(200).json({
            success: true,
            data: {
                overview: {
                    totalDocuments,
                    totalFlashcardSets,
                    totalFlashcards,
                    reviewedFlashcards,
                    starredFlashcards,
                    totalQuizzes,
                    completedQuizzes,
                    averageScore,
                    studyStreak
                },
                recentActivity: {
                    documents: recentDocuments,
                    quizzes: recentQuizzes
                }
            }
        });
    } catch (error) {
        next(error);
    }
};