import Document from '../models/Document.js';
import Flashcard from '../models/FlashCard.js';
import Quiz from '../models/Quiz.js';
import { extractTextFromPDF } from '../utils/pdfParser.js';
import { chunkText } from '../utils/textChunker.js';
import fs from 'fs/promises';
import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';
import ChatHistory from '../models/ChatHistory.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadDir = path.join(__dirname, '../uploads/documents');
const resolvedUploadDir = path.resolve(uploadDir);

const fileExists = async (targetPath) => {
    try {
        await fs.access(targetPath);
        return true;
    } catch {
        return false;
    }
};

const decodeThenBasename = (value) => {
    if (!value) return '';

    let decoded = value;
    try {
        decoded = decodeURIComponent(value);
    } catch {
        decoded = value;
    }

    return path.basename(decoded);
};

const getRawLastPathSegment = (filePath) => {
    if (!filePath) return '';

    if (filePath.startsWith('http://') || filePath.startsWith('https://')) {
        try {
            const pathname = new URL(filePath).pathname;
            const segments = pathname.split('/').filter(Boolean);
            return segments.length ? segments[segments.length - 1] : '';
        } catch {
            return '';
        }
    }

    const segments = filePath.split('/').filter(Boolean);
    return segments.length ? segments[segments.length - 1] : '';
};

const resolveUploadPathIfSafe = (fileName) => {
    if (!fileName) return null;

    const candidatePath = path.resolve(uploadDir, fileName);
    if (!candidatePath.startsWith(resolvedUploadDir + path.sep)) {
        return null;
    }

    return candidatePath;
};

const getOnDiskFilePath = async (document) => {
    const rawPathSegment = getRawLastPathSegment(document.filePath);
    const candidates = [
        decodeThenBasename(document.fileName || ''),
        decodeThenBasename(rawPathSegment),
        path.basename(rawPathSegment),
    ];

    for (const candidateName of candidates) {
        const safePath = resolveUploadPathIfSafe(candidateName);
        if (!safePath) {
            continue;
        }

        if (await fileExists(safePath)) {
            return safePath;
        }
    }

    return null;
};

//@desc     Upload PDF document
//@route    POST /api/documents/upload
//@access   Private
export const uploadDocuments = async (req, res, next) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                error: 'Please provide a PDF document ',
                statusCode: 400
            });
        }

        const { title } = req.body;
        if (!title) {
            //Delete uploaded file if no title provided
            await fs.unlink(req.file.path);
            return res.status(400).json({
                success: false,
                error: 'Please provide a document title',
                statusCode: 400
            });
        }

        //Construct the url for the uploaded file
        const baseUrl = `http://localhost:${process.env.PORT || 8080}`;
        const fileUrl = `${baseUrl}/upload/documents/${req.file.filename}`;

        //Create a Document record
        const document = await Document.create({
            userId: req.user._id,
            title,
            fileName: req.file.originalname,
            filePath: fileUrl,
            fileSize: req.file.size,
            status: 'processing'
        });

        //Process PDF in background ( in production, use a queue like Bull)
        processPDF(document._id, req.file.path).catch(err => {
            console.error('PDF processing error: ', err);
        });

        res.status(201).json({
            success: true,
            data: document,
            message: 'Document uploaded Successfully. Processing in progress...'
        });
    } catch (error) {
        //Clean up file on error
        if (req.file) {
            await fs.unlink(req.file.path).catch(() => { });
        }
        next(error);
    }
};


//Helper function to process PDF
const processPDF = async (documentId, filePath) => {
    try {
        const { text } = await extractTextFromPDF(filePath);

        //Create chunks
        const chunks = chunkText(text, 500, 50);

        //Update document
        await Document.findByIdAndUpdate(documentId, {
            extractedText: text,
            chunks: chunks,
            status: 'ready'
        });
        console.log(`Document ${documentId} processed successfully`);
    } catch (error) {
        console.error(`Error processing document ${documentId}:`, error);

        await Document.findByIdAndUpdate(documentId, {
            status: 'failed'
        });
    }
}

//@desc     Get all user Documents
//@route    GET /api/documents
//@access   Private
export const getDocuments = async (req, res, next) => {
    try {
        const documents = await Document.aggregate([
            {
                $match: { userId: new mongoose.Types.ObjectId(req.user._id) }
            },
            {
                $lookup: {
                    from: 'flashcards',
                    localField: '_id',
                    foreignField: 'documentId',
                    as: 'flashcardSets'
                }
            },
            {
                $lookup: {
                    from: 'quizzes',
                    localField: '_id',
                    foreignField: 'documentId',
                    as: 'quizzes'
                }
            },
            {
                $addFields: {
                    flashcardCount: { $size: '$flashcardSets' },
                    quizCount: { $size: '$quizzes' },
                }
            },
            {
                $project: {
                    extractedText: 0,
                    chunks: 0,
                    flashcardSets: 0,
                    quizzes: 0
                }
            },
            {
                $sort: {
                    uploadDate: -1
                }
            }
        ]);

        res.status(200).json({
            success: true,
            count: documents.length,
            data: documents
        });
    } catch (error) {
        next(error);
    }
};

//@desc     Get a single user Document with chunks
//@route    GET /api/documents/:id
//@access   Private
export const getDocument = async (req, res, next) => {
    try {
        const document = await Document.findOne({
            _id: req.params.id,
            userId: req.user._id
        });

        if (!document) {
            return res.status(404).json({
                success: false,
                error: 'Document not found',
                statusCode: 404
            });
        }

        //Get counts of associated flashcards and quizzes
        const flashcardCount = await Flashcard.countDocuments({ documentId: document._id, userId: req.user._id });
        const quizCount = await Quiz.countDocuments({ documentId: document._id, userId: req.user._id });

        //Update last accessed
        document.lastAccessed = Date.now();
        await document.save();

        //Combine document data and counts
        const documentData = document.toObject();
        documentData.flashcardCount = flashcardCount;
        documentData.quizCount = quizCount;

        res.status(200).json({
            success: true,
            data: documentData
        });
    } catch (error) {
        next(error);
    }
};

//@desc     Get a user's PDF file
//@route    GET /api/documents/:id/file
//@access   Private
export const getDocumentFile = async (req, res, next) => {
    try {
        const document = await Document.findOne({
            _id: req.params.id,
            userId: req.user._id
        });

        if (!document) {
            return res.status(404).json({
                success: false,
                error: 'Document not found',
                statusCode: 404
            });
        }

        const resolvedPath = await getOnDiskFilePath(document);

        if (!resolvedPath) {
            return res.status(404).json({
                success: false,
                error: 'Document file not found',
                statusCode: 404
            });
        }

        const downloadName = path.basename(document.fileName || 'document.pdf');
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `inline; filename="${downloadName}"`);

        return res.sendFile(resolvedPath);
    } catch (error) {
        next(error);
    }
};

//@desc     Delete a Documents
//@route    DELETE /api/documents/:id
//@access   Private
export const deleteDocument = async (req, res, next) => {
    try {
        const document = await Document.findOne({
            _id: req.params.id,
            userId: req.user._id
        });

        if (!document) {
            return res.status(404).json({
                success: false,
                error: 'Document not found',
                statusCode: 404
            });
        }

        //1. Delete everything that belongs to this document first.
        //   If this fails, the document is kept so the user can simply retry.
        const owner = { documentId: document._id, userId: req.user._id };
        await Promise.all([
            Flashcard.deleteMany(owner),
            Quiz.deleteMany(owner),
            ChatHistory.deleteMany(owner),
        ]);

        //2. Delete the document record
        await document.deleteOne();

        //3. Delete the PDF file from disk (a failure here never blocks the delete)
        const resolvedPath = await getOnDiskFilePath(document);
        if (resolvedPath) {
            try {
                await fs.unlink(resolvedPath);
            } catch (unlinkError) {
                if (unlinkError.code !== 'ENOENT') {
                    console.error('Failed to delete document file:', {
                        documentId: document._id.toString(),
                        filePath: resolvedPath,
                        message: unlinkError.message,
                    });
                }
            }
        }

        res.status(200).json({
            success: true,
            message: 'Document deleted successfully'
        });
    } catch (error) {
        next(error);
    }
};



