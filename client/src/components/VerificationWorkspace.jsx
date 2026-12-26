import { useState } from 'react';
import { api } from '../api.js';
import DocumentViewer from './DocumentViewer.jsx';
import AuditLogPanel from './AuditLogPanel.jsx';

const FIELDS = ['vendorName', 'vendorAddress', 'taxId', 'invoiceNumber', 'poNumber', 'invoiceDate', 'dueDate',
  'currency', 'subtotal', 'taxTotal', 'discountTotal', 'grandTotal'];
const LINE = ['description', 'quantity', 'unitPrice', 'lineTotal', 'taxRate'];
const label = (f) => f.replace(/[A-Z]/g, (c) => ` ${c.toLowerCase()}`).replace(/^./, (c) => c.toUpperCase());

export default function VerificationWorkspace({ invoice, onChange, onClose }) {
  const [form, setForm] = useState(invoice.verifiedData);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const dirty = JSON.stringify(form) !== JSON.stringify(invoice.verifiedData);

  async function run(path, method, body, after) {
    setBusy(true);
    setError('');
    try {
      const saved = await api(`/${invoice._id}${path}`, { method, body });
      if (saved) setForm(saved.verifiedData);
      after?.();
    } catch (e) { setError(e.message); }
    await onChange();
    setBusy(false);
  }

  const approve = () => {
    const note = invoice.triageStatus === 'FLAGGED' ? window.prompt('This invoice is flagged. Why approve it?') : '';
    if (note !== null) run('/approve', 'POST', { note });
  };
  const hold = () => {
    const reason = window.prompt('Reason for flagging or holding?');
    if (reason) run('/flag', 'POST', { reason });
  };
  const setLine = (i, key, value) =>
    setForm({ ...form, lineItems: form.lineItems.map((l, n) => (n === i ? { ...l, [key]: value } : l)) });

  return (
    <div>
      <button className="btn mb-2" onClick={() => (!dirty || window.confirm('Discard unsaved edits?')) && onClose()}>Back to queue</button>
      <div className="grid gap-4 lg:grid-cols-2">
        <DocumentViewer url={invoice.fileUrl} mimeType={invoice.mimeType} name={invoice.fileName} />
        <section className="space-y-3 rounded border bg-white p-3 lg:h-[82vh] lg:overflow-auto">
          <p className="font-semibold">{invoice.triageStatus}, trust score {invoice.trustScore}</p>
          {invoice.extractionNote && <p className="rounded bg-slate-200 p-2 text-sm">{invoice.extractionNote}</p>}
          {invoice.flags.map((f, i) => (
            <p key={i} className={`border-l-4 p-2 text-sm ${f.severity === 'critical' ? 'border-red-700 bg-red-50' : 'border-amber-500 bg-amber-50'}`}>{f.message}</p>
          ))}
          <div className="grid grid-cols-2 gap-2">
            {FIELDS.map((f) => {
              const c = invoice.fieldConfidence?.[f];
              return (
                <label key={f} className="text-sm">
                  <span className="flex justify-between">{label(f)}
                    {c !== undefined && <span className={`rounded px-1 ${c >= 85 ? 'bg-green-100' : c >= 70 ? 'bg-amber-100' : 'bg-red-100'}`}>{c}%</span>}
                  </span>
                  <input className="input" value={form[f] ?? ''} onChange={(e) => setForm({ ...form, [f]: e.target.value })} />
                </label>
              );
            })}
          </div>
          <h2 className="font-semibold">Line items</h2>
          {form.lineItems.map((l, i) => (
            <div key={i} className="grid grid-cols-[2fr_repeat(4,1fr)_auto] gap-1">
              {LINE.map((k) => (
                <input key={k} className="input" aria-label={label(k)} placeholder={label(k)} value={l[k] ?? ''} onChange={(e) => setLine(i, k, e.target.value)} />
              ))}
              <button className="btn" aria-label="Remove line" onClick={() => setForm({ ...form, lineItems: form.lineItems.filter((_, n) => n !== i) })}>×</button>
            </div>
          ))}
          <button className="btn" onClick={() => setForm({ ...form, lineItems: [...form.lineItems, {}] })}>Add line</button>
          {error && <p role="alert" className="text-red-800">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <button className="btn" disabled={busy || !dirty} onClick={() => run('', 'PATCH', { verifiedData: form })}>Save edits</button>
            <button className="btn" disabled={busy || dirty || invoice.triageStatus === 'APPROVED'} onClick={approve}>Approve</button>
            <button className="btn" disabled={busy || dirty} onClick={hold}>Flag or hold</button>
            <button className="btn ml-auto text-red-800" disabled={busy}
              onClick={() => window.confirm('Delete this invoice and its audit log?') && run('', 'DELETE', undefined, onClose)}>Delete</button>
          </div>
          <AuditLogPanel entries={invoice.auditLog} />
        </section>
      </div>
    </div>
  );
}
