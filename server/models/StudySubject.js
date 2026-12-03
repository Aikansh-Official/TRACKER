import mongoose from 'mongoose';

const { Schema } = mongoose;
const note = new Schema({
  title: { type: String, required: true, maxlength: 120 },
  text: { type: String, required: true, maxlength: 12000 },
  copyId: { type: String, maxlength: 36, default: undefined },
}, { timestamps: true });

const subject = new Schema({
  userId: { type: Schema.Types.ObjectId, required: true, ref: 'User' },
  name: { type: String, required: true, maxlength: 80 },
  nameKey: { type: String, required: true },
  notes: { type: [note], default: [] },
  revision: { type: Number, default: 1 },
}, { timestamps: true, versionKey: false });

subject.index({ userId: 1, nameKey: 1 }, { unique: true });
export default mongoose.model('StudySubject', subject);
