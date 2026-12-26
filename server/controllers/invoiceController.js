import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import Invoice from '../models/Invoice.js';
import { extractInvoice, HEADER_FIELDS, TOTAL_FIELDS } from '../services/extractionService.js';
import { validateInvoice } from '../services/validationService.js';

const EXT = { 'application/pdf': 'pdf', 'image/png': 'png', 'image/jpeg': 'jpg' };
const MAGIC = { 'application/pdf': '25504446', 'image/png': '89504e47', 'image/jpeg': 'ffd8ff' };
const fail = (status, message) => Object.assign(new Error(message), { status });
const toNum = (v) => (v === '' || v === null || v === undefined || !Number.isFinite(Number(v)) ? null : Number(v));
const toStr = (v) => (v === null || v === undefined || v === '' ? null : String(v).trim());

/** Whitelist and type-coerce invoice data from the model or the browser. */
function clean(input = {}) {
  const out = {};
  HEADER_FIELDS.forEach((f) => (out[f] = toStr(input[f])));
  TOTAL_FIELDS.forEach((f) => (out[f] = toNum(input[f])));
  out.lineItems = (Array.isArray(input.lineItems) ? input.lineItems : []).map((l) => ({
    description: toStr(l?.description), quantity: toNum(l?.quantity), unitPrice: toNum(l?.unitPrice),
    lineTotal: toNum(l?.lineTotal), taxRate: toNum(l?.taxRate),
  }));
  return out;
}

async function findOr404(id) {
  const doc = await Invoice.findById(id);
  if (!doc) throw fail(404, 'Invoice not found');
  return doc;
}

export async function upload(req, res) {
  const file = req.file;
  if (!file) throw fail(400, 'Choose a PDF, PNG or JPG file');
  if (!file.buffer.toString('hex', 0, 4).startsWith(MAGIC[file.mimetype])) throw fail(400, 'File contents do not match its type');

  const fileHash = crypto.createHash('sha256').update(file.buffer).digest('hex');
  const stored = `${fileHash}.${EXT[file.mimetype]}`;
  await fs.mkdir('uploads', { recursive: true });
  await fs.writeFile(`uploads/${stored}`, file.buffer);

  const { data, confidence, note } = await extractInvoice(file);
  const doc = new Invoice({
    fileName: file.originalname, fileHash, fileUrl: `/uploads/${stored}`, mimeType: file.mimetype,
    rawExtracted: data, verifiedData: clean(data), fieldConfidence: confidence, extractionNote: note,
    auditLog: [{ action: 'UPLOAD', note: note || 'Extracted by AI' }],
  });
  await validateInvoice(doc);
  await doc.save();
  res.status(201).json(doc);
}

export async function list(req, res) {
  const { status, search } = req.query;
  const query = {};
  if (typeof status === 'string' && status) query.triageStatus = status;
  if (typeof search === 'string' && search) {
    const rx = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    query.$or = ['fileName', 'verifiedData.vendorName', 'verifiedData.invoiceNumber'].map((k) => ({ [k]: rx }));
  }
  res.json(await Invoice.find(query).sort({ createdAt: -1 }).lean());
}

export async function getOne(req, res) {
  res.json(await findOr404(req.params.id));
}

export async function update(req, res) {
  const doc = await findOr404(req.params.id);
  const before = doc.verifiedData;
  const after = clean({ ...before, ...req.body.verifiedData });
  let changed = false;
  for (const field of Object.keys(after)) {
    if (JSON.stringify(before[field] ?? null) === JSON.stringify(after[field])) continue;
    doc.auditLog.push({ action: 'EDIT', field, oldValue: before[field], newValue: after[field] });
    // A field the clerk has corrected is no longer "low confidence"
    doc.fieldConfidence = { ...doc.fieldConfidence, [field]: 100 };
    changed = true;
  }
  if (changed) {
    doc.verifiedData = after;
    await validateInvoice(doc); // any edit also withdraws a previous approval
    await doc.save();
  }
  res.json(doc);
}

export async function approve(req, res) {
  const doc = await findOr404(req.params.id);
  if (doc.triageStatus === 'APPROVED') return res.json(doc);
  await validateInvoice(doc); // re-check against the latest data
  const note = toStr(req.body?.note);
  if (doc.triageStatus === 'FLAGGED' && !note) {
    await doc.save();
    throw fail(409, 'This invoice is flagged. Add a reason to approve it.');
  }
  doc.triageStatus = 'APPROVED';
  doc.auditLog.push({ action: 'APPROVE', note });
  await doc.save();
  res.json(doc);
}

export async function flag(req, res) {
  const doc = await findOr404(req.params.id);
  const reason = toStr(req.body?.reason);
  if (!reason) throw fail(400, 'A reason is required');
  doc.manualHold = reason;
  await validateInvoice(doc);
  doc.auditLog.push({ action: 'FLAG', note: reason });
  await doc.save();
  res.json(doc);
}

export async function remove(req, res) {
  const doc = await findOr404(req.params.id);
  await doc.deleteOne();
  if (!(await Invoice.exists({ fileHash: doc.fileHash }))) await fs.rm(`.${doc.fileUrl}`, { force: true });
  res.status(204).end();
}

/** Quote every cell and defuse spreadsheet formulas in text. */
const cell = (v) => {
  let s = String(v ?? '');
  if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};

export async function exportData(req, res) {
  const { status, format = 'csv' } = req.query;
  const query = typeof status === 'string' && status ? { triageStatus: status } : {};
  const docs = await Invoice.find(query).sort({ createdAt: 1 }).lean();
  res.attachment(`invoices.${format === 'json' ? 'json' : 'csv'}`);
  if (format === 'json') return res.json(docs);
  const cols = [...HEADER_FIELDS, ...TOTAL_FIELDS];
  const rows = docs.map((d) => [...cols.map((c) => d.verifiedData?.[c]), d.triageStatus, d.trustScore]);
  res.send([[...cols, 'status', 'trustScore'], ...rows].map((r) => r.map(cell).join(',')).join('\r\n'));
}
