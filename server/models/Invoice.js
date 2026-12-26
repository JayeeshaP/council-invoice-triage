import mongoose from 'mongoose';

const flag = new mongoose.Schema({ code: String, severity: String, message: String, field: String }, { _id: false });
const audit = new mongoose.Schema({
  action: String, field: String,
  oldValue: mongoose.Schema.Types.Mixed, newValue: mongoose.Schema.Types.Mixed,
  note: String, timestamp: { type: Date, default: Date.now },
}, { _id: false });

const invoice = new mongoose.Schema({
  fileName: String,
  fileHash: { type: String, index: true },
  fileUrl: String,
  mimeType: String,
  rawExtracted: Object,   // what the AI said; never edited
  verifiedData: Object,   // the clerk's working copy
  fieldConfidence: Object,
  extractionNote: String, // why extraction failed or was mocked
  trustScore: Number,
  triageStatus: { type: String, enum: ['READY', 'NEEDS_REVIEW', 'FLAGGED', 'APPROVED'], index: true },
  manualHold: String,     // clerk's hold reason, survives re-validation
  flags: [flag],
  auditLog: [audit],
}, { timestamps: true, minimize: false });

export default mongoose.model('Invoice', invoice);
