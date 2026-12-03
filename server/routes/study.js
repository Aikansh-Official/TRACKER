import { Router } from 'express';
import mongoose from 'mongoose';
import { requireAuth } from '../middleware/auth.js';
import StudySubject from '../models/StudySubject.js';
import { createStudyAnswerService, findStudySources } from '../services/studyAnswers.js';

const MAX_NOTES = 40;
const objectId = value => typeof value === 'string' && mongoose.isObjectIdOrHexString(value);
const field = (value, max) => typeof value === 'string' && value.length <= max ? value.trim() : '';
const nameKey = name => name.normalize('NFKC').toLowerCase();
const summary = ({ _id, name, revision, updatedAt, noteCount, notes }) => ({ id: String(_id), name, revision, updatedAt, noteCount: noteCount ?? notes.length });
const details = subject => ({ ...summary(subject), notes: subject.notes.map(({ _id, title, text, updatedAt }) => ({ id: String(_id), title, text, updatedAt })) });
const missing = res => res.status(404).json({ message: 'Subject or note could not be found.' });

export default function createStudyRouter(settings) {
  const router = Router();
  const answers = createStudyAnswerService(settings);
  const lastRequests = new Map();
  let windowStart = Date.now();

  router.use(requireAuth);
  router.use((req, res, next) => {
    res.set('Cache-Control', 'private, no-store');
    if (!objectId(req.user.id)) return res.status(401).json({ message: 'Sign in again to open your subjects.' });
    req.studyOwner = new mongoose.Types.ObjectId(req.user.id);
    next();
  });
  router.param('subjectId', (req, res, next, id) => {
    if (!objectId(id)) return missing(res);
    req.studyFilter = { _id: id, userId: req.studyOwner };
    next();
  });
  router.param('noteId', (_req, res, next, id) => objectId(id) ? next() : missing(res));

  router.get('/', async (req, res) => {
    const page = req.query.page === undefined ? 1 : Number(req.query.page);
    if (!Number.isSafeInteger(page) || page < 1 || page > 1000) return res.status(400).json({ message: 'Choose a valid page.' });
    const subjects = await StudySubject.aggregate([
      { $match: { userId: req.studyOwner } },
      { $sort: { nameKey: 1 } },
      { $skip: (page - 1) * 24 },
      { $limit: 25 },
      { $project: { name: 1, revision: 1, updatedAt: 1, noteCount: { $size: '$notes' } } },
    ]);
    res.json({ subjects: subjects.slice(0, 24).map(summary), hasMore: subjects.length > 24, aiAvailable: answers.configured, aiProvider: answers.provider });
  });
  router.post('/', async (req, res) => {
    const name = field(req.body?.name, 80);
    if (!name) return res.status(400).json({ message: 'Enter a subject name of 1–80 characters.' });
    try {
      await StudySubject.init();
      const subject = await StudySubject.create({ name, nameKey: nameKey(name), userId: req.studyOwner });
      res.status(201).json({ subject: details(subject) });
    } catch (error) {
      if (error.code === 11000) return res.status(409).json({ message: 'You already have a subject with that name.' });
      throw error;
    }
  });
  router.get('/:subjectId', async (req, res) => {
    const subject = await StudySubject.findOne(req.studyFilter).lean();
    if (!subject) return missing(res);
    res.json({ subject: details(subject) });
  });

  async function change(req, res, update, noteId = null) {
    const revision = req.body?.revision;
    if (!Number.isSafeInteger(revision) || revision < 1) return res.status(400).json({ message: 'Reload the subject before saving.' });
    const filter = { ...req.studyFilter, ...(noteId ? { 'notes._id': noteId } : {}) };
    const updated = await StudySubject.findOneAndUpdate({ ...filter, revision }, { ...update, $inc: { revision: 1 } }, { new: true, runValidators: true }).lean();
    if (updated) return res.json({ subject: details(updated) });
    if (await StudySubject.exists(filter)) return res.status(409).json({ message: 'This subject changed in another tab. Refresh it before saving again.' });
    return missing(res);
  }
  router.patch('/:subjectId', async (req, res) => {
    const name = field(req.body?.name, 80);
    if (!name) return res.status(400).json({ message: 'Enter a subject name of 1–80 characters.' });
    try { return await change(req, res, { $set: { name, nameKey: nameKey(name) } }); }
    catch (error) {
      if (error.code === 11000) return res.status(409).json({ message: 'You already have a subject with that name.' });
      throw error;
    }
  });
  router.delete('/:subjectId', async (req, res) => {
    const revision = req.body?.revision;
    if (!Number.isSafeInteger(revision) || revision < 1) return res.status(400).json({ message: 'Reload the subject before deleting.' });
    const deleted = await StudySubject.findOneAndDelete({ ...req.studyFilter, revision });
    if (deleted) return res.sendStatus(204);
    if (await StudySubject.exists(req.studyFilter)) return res.status(409).json({ message: 'This subject changed in another tab. Refresh it before deleting.' });
    return missing(res);
  });
  router.post('/:subjectId/notes', async (req, res) => {
    const title = field(req.body?.title, 120);
    const text = field(req.body?.text, 12000);
    if (!title || !text) return res.status(400).json({ message: 'Enter a title and up to 12,000 characters of note text.' });
    const copyId = req.body?.copyId;
    if (copyId !== undefined && (typeof copyId !== 'string' || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(copyId))) {
      return res.status(400).json({ message: 'Invalid note copy ID.' });
    }
    const duplicate = copyId ? { 'notes.copyId': copyId } : null;
    const filter = { ...req.studyFilter, [`notes.${MAX_NOTES - 1}`]: { $exists: false }, ...(duplicate ? { 'notes.copyId': { $ne: copyId } } : {}) };
    const subject = await StudySubject.findOneAndUpdate(filter, { $push: { notes: { title, text, copyId } }, $inc: { revision: 1 } }, { new: true, runValidators: true }).lean();
    if (subject) return res.status(201).json({ subject: details(subject) });
    const existing = duplicate && await StudySubject.findOne({ ...req.studyFilter, ...duplicate }).lean();
    if (existing) return res.json({ subject: details(existing) });
    if (await StudySubject.exists(req.studyFilter)) return res.status(409).json({ message: 'This subject has 40 notes. Remove one before adding another.' });
    return missing(res);
  });
  router.patch('/:subjectId/notes/:noteId', (req, res) => {
    const title = field(req.body?.title, 120);
    const text = field(req.body?.text, 12000);
    if (!title || !text) return res.status(400).json({ message: 'Enter a title and up to 12,000 characters of note text.' });
    return change(req, res, { $set: { 'notes.$.title': title, 'notes.$.text': text, 'notes.$.updatedAt': new Date() } }, req.params.noteId);
  });
  router.delete('/:subjectId/notes/:noteId', (req, res) => change(req, res, { $pull: { notes: { _id: req.params.noteId } } }, req.params.noteId));
  router.post('/:subjectId/ask', async (req, res) => {
    const question = field(req.body?.question, 500);
    if (!question) return res.status(400).json({ message: 'Enter a question of 1–500 characters.' });
    const suppliedContext = req.body?.previousQuestions;
    if (suppliedContext !== undefined && (!Array.isArray(suppliedContext) || suppliedContext.length > 2 || suppliedContext.some(value => !field(value, 250)))) {
      return res.status(400).json({ message: 'The conversation context is invalid.' });
    }
    const previousQuestions = (suppliedContext || []).map(value => value.trim());
    const subject = await StudySubject.findOne(req.studyFilter).select('notes').lean();
    if (!subject) return missing(res);
    let sources = findStudySources(subject.notes, question);
    if (!sources.length && previousQuestions.length && /^(and|can you|could you|how|why|what|explain|give)\b/i.test(question)) {
      sources = findStudySources(subject.notes, `${question} ${previousQuestions.at(-1)}`);
    }
    if (!sources.length) return res.json({ sources, answer: null, message: 'No matching passages. Try a term from your notes or add another note.' });
    if (req.body?.shareWithAi !== true) return res.json({ sources, answer: null });
    if (!answers.configured) return res.json({ sources, answer: null, message: 'AI answers are unavailable. You can still read the matching passages.' });
    if (Date.now() - windowStart >= 60000) { windowStart = Date.now(); lastRequests.clear(); }
    const count = lastRequests.get(req.user.id) || 0;
    if (count >= 5 || (!count && lastRequests.size >= 500)) return res.json({ sources, answer: null, message: 'AI request limit reached. Try again in a minute.' });
    lastRequests.set(req.user.id, count + 1);
    try {
      if (settings.reserveAi && !(await settings.reserveAi())) return res.json({ sources, answer: null, message: 'Today’s AI limit has been reached. The matching passages are below.' });
      return res.json({ sources, answer: await answers.generate(question, sources, previousQuestions) });
    }
    catch { return res.json({ sources, answer: null, message: 'AI could not answer this time. Your matching passages are below.' }); }
  });
  return router;
}
