// One-off cleanup: finds Flashcard, Quiz and ChatHistory records whose document no longer exists.
// DRY RUN by default (only prints counts).  Add --delete to really remove them.
// Run from the backend folder:  node scripts/cleanup-orphans.js [--delete]
import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import Document from '../models/Document.js';
import Flashcard from '../models/FlashCard.js';
import Quiz from '../models/Quiz.js';
import ChatHistory from '../models/ChatHistory.js';

const shouldDelete = process.argv.includes('--delete');

const run = async () => {
    if (!process.env.MONGODB_URI) {
        console.error('MONGODB_URI is not set. Run this from the backend folder.');
        process.exit(1);
    }

    await mongoose.connect(process.env.MONGODB_URI);
    console.log(`Connected to database "${mongoose.connection.name}"`);
    console.log(shouldDelete ? 'MODE: DELETE' : 'MODE: DRY RUN (nothing will be changed)');

    const documentIds = await Document.find({}).distinct('_id');
    console.log(`Documents that exist: ${documentIds.length}`);

    const orphanFilter = { documentId: { $nin: documentIds } };
    const targets = [
        ['Flashcard sets', Flashcard],
        ['Quizzes', Quiz],
        ['Chat histories', ChatHistory],
    ];

    for (const [label, Model] of targets) {
        const count = await Model.countDocuments(orphanFilter);
        console.log(`${label} without a document: ${count}`);

        if (shouldDelete && count > 0) {
            const result = await Model.deleteMany(orphanFilter);
            console.log(`  -> deleted ${result.deletedCount}`);
        }
    }

    if (!shouldDelete) {
        console.log('Dry run finished. To delete the orphans, run again with --delete');
    }
};

run()
    .catch((err) => {
        console.error('Cleanup failed:', err.message);
        process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());