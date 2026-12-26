import { useState } from 'react';
import { Download } from 'lucide-react';

export default function ExportControls() {
  const [status, setStatus] = useState('APPROVED');
  return (
    <div className="flex items-center gap-2 text-slate-900">
      <select aria-label="Export status" className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
        <option value="">All</option>
        {['APPROVED', 'READY', 'NEEDS_REVIEW', 'FLAGGED'].map((s) => <option key={s}>{s}</option>)}
      </select>
      {['csv', 'json'].map((f) => (
        <a key={f} className="btn" href={`/api/invoices/export?format=${f}&status=${status}`}><Download size={14} />{f.toUpperCase()}</a>
      ))}
    </div>
  );
}
