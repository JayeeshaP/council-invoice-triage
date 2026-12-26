import Invoice from '../models/Invoice.js';

const TOL = 0.02;
const DAY = 864e5;
const near = (a, b) => Math.abs(a - b) <= TOL + 1e-9;
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

/** Lowercase, drop leading zeros in digit runs, then drop punctuation and spaces. */
export const normalize = (s) =>
  String(s ?? '').toLowerCase().replace(/\d+/g, (d) => d.replace(/^0+(?=\d)/, '')).replace(/[^a-z0-9]/g, '');

/** Treat common OCR look-alikes as the same character. */
const deOcr = (s) => normalize(String(s ?? '').toLowerCase().replace(/o/g, '0').replace(/[il]/g, '1'));

function levenshtein(a, b) {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++)
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}
const similarity = (a, b) => 1 - levenshtein(a, b) / (Math.max(a.length, b.length) || 1);

/** Compare only with earlier uploads, so the original is not flagged as its own copy. */
async function duplicateFlags(doc, d, add) {
  const filter = { _id: { $ne: doc._id } };
  if (doc.createdAt) filter.createdAt = { $lt: doc.createdAt };
  const others = await Invoice.find(filter, 'fileName fileHash verifiedData').lean();
  const vendor = normalize(d.vendorName);
  const number = normalize(d.invoiceNumber);

  for (const o of others) {
    const v = o.verifiedData || {};
    const oVendor = normalize(v.vendorName);
    const oNumber = normalize(v.invoiceNumber);
    const see = `(see ${o.fileName}, ${v.invoiceNumber || 'no number'})`;

    if (o.fileHash === doc.fileHash) add('DUPLICATE_FILE', 'critical', 60, `Identical file already uploaded ${see}`);
    if (vendor && number && vendor === oVendor && number === oNumber) {
      add('DUPLICATE_INVOICE', 'critical', 60, `Same vendor and invoice number ${see}`, 'invoiceNumber');
      continue;
    }
    if (vendor && vendor === oVendor && isNum(d.grandTotal) && isNum(v.grandTotal) && near(d.grandTotal, v.grandTotal)
        && Math.abs(Date.parse(d.invoiceDate) - Date.parse(v.invoiceDate)) <= 3 * DAY)
      add('FINGERPRINT_MATCH', 'warning', 30, `Same vendor and total within 3 days ${see}`, 'grandTotal');
    // Sequential numbers (1042, 1043) are normal, so require an OCR-style or same-amount match
    if (vendor && number && oNumber && similarity(vendor, oVendor) >= 0.8
        && (deOcr(d.invoiceNumber) === deOcr(v.invoiceNumber)
          || (levenshtein(number, oNumber) <= 1 && d.grandTotal === v.grandTotal)))
      add('FUZZY_DUPLICATE', 'warning', 40, `Possible typo duplicate ${see}`, 'invoiceNumber');
  }
}

function mathFlags(d, add) {
  const severity = (diff) => (Math.abs(diff) > 1 ? ['critical', 55] : ['warning', 20]);
  const check = (code, actual, expected, label, field) => {
    if (!isNum(actual) || !isNum(expected) || near(actual, expected)) return;
    const [sev, points] = severity(actual - expected);
    add(code, sev, points, `${label}: shows ${actual.toFixed(2)}, expected ${expected.toFixed(2)}`, field);
  };
  const items = d.lineItems || [];
  items.forEach((l, i) => {
    if (isNum(l.quantity) && isNum(l.unitPrice))
      check('LINE_MATH', l.lineTotal, l.quantity * l.unitPrice, `Line ${i + 1} total`, 'lineItems');
  });
  if (items.length && items.every((l) => isNum(l.lineTotal)))
    check('SUBTOTAL_MATH', d.subtotal, items.reduce((s, l) => s + l.lineTotal, 0), 'Subtotal', 'subtotal');
  if (isNum(d.subtotal))
    check('TOTAL_MATH', d.grandTotal, d.subtotal + (d.taxTotal || 0) - (d.discountTotal || 0), 'Grand total', 'grandTotal');
}

function sanityFlags(d, confidence, add) {
  for (const f of ['vendorName', 'invoiceNumber', 'invoiceDate', 'grandTotal'])
    if (d[f] === null || d[f] === undefined || d[f] === '') add('MISSING_FIELD', 'critical', 25, `Missing ${f}`, f);
  if (!d.poNumber) add('MISSING_PO', 'warning', 10, 'No purchase order number', 'poNumber');
  const date = Date.parse(d.invoiceDate);
  if (Date.parse(d.dueDate) < date) add('DUE_BEFORE_INVOICE', 'warning', 20, 'Due date is before invoice date', 'dueDate');
  if (date > Date.now()) add('FUTURE_DATE', 'warning', 25, 'Invoice date is in the future', 'invoiceDate');
  if (Date.now() - date > 90 * DAY) add('STALE', 'warning', 20, 'Invoice is more than 90 days old', 'invoiceDate');
  if (isNum(d.grandTotal) && d.grandTotal <= 0)
    add('NON_POSITIVE_TOTAL', 'warning', 30, 'Zero or negative total (possible credit note)', 'grandTotal');
  const low = Object.entries(confidence || {}).filter(([, c]) => c < 70).map(([f]) => f);
  if (low.length) add('LOW_CONFIDENCE', 'warning', 20, `Check low-confidence fields: ${low.join(', ')}`);
}

/** Sets flags, trustScore and triageStatus on the document (does not save). */
export async function validateInvoice(doc) {
  const d = doc.verifiedData || {};
  const flags = [];
  let score = 100;
  const add = (code, severity, points, message, field) => {
    flags.push({ code, severity, message, field });
    score -= points;
  };
  await duplicateFlags(doc, d, add);
  mathFlags(d, add);
  sanityFlags(d, doc.fieldConfidence, add);
  if (doc.manualHold) add('MANUAL_HOLD', 'critical', 0, doc.manualHold);

  const critical = flags.some((f) => f.severity === 'critical');
  if (flags.some((f) => /^DUPLICATE|_MATH$/.test(f.code) && f.severity === 'critical')) score = Math.min(score, 40);
  doc.flags = flags;
  doc.trustScore = Math.max(0, score);
  doc.triageStatus = critical || score < 50 ? 'FLAGGED' : score >= 85 ? 'READY' : 'NEEDS_REVIEW';
}
