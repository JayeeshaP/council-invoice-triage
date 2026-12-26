import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';
import StatsBar from './components/StatsBar.jsx';
import UploadDropzone from './components/UploadDropzone.jsx';
import InvoiceQueue from './components/InvoiceQueue.jsx';
import VerificationWorkspace from './components/VerificationWorkspace.jsx';
import ExportControls from './components/ExportControls.jsx';

export default function App() {
  const [invoices, setInvoices] = useState([]); // unfiltered; the queue filters locally
  const [selectedId, setSelectedId] = useState(null);
  const [error, setError] = useState('');

  const refresh = useCallback(() =>
    api('').then((d) => { setInvoices(d); setError(''); }).catch((e) => setError(e.message)), []);
  useEffect(() => { refresh(); }, [refresh]);

  const selected = invoices.find((i) => i._id === selectedId);

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="flex flex-wrap items-center justify-between gap-2 bg-teal-900 px-4 py-3 text-white">
        <h1 className="text-lg font-semibold">Council invoice triage</h1>
        <ExportControls />
      </header>
      <main className="space-y-4 p-4">
        {error && <p role="alert" className="rounded bg-red-100 p-2 text-red-900">{error}</p>}
        <StatsBar invoices={invoices} />
        {selected ? (
          <VerificationWorkspace key={selected._id} invoice={selected} onChange={refresh} onClose={() => setSelectedId(null)} />
        ) : (
          <>
            <UploadDropzone onUploaded={refresh} />
            <InvoiceQueue invoices={invoices} onSelect={setSelectedId} />
          </>
        )}
      </main>
    </div>
  );
}
