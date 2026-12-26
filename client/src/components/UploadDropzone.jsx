import { useState } from 'react';
import { Loader2, Upload } from 'lucide-react';
import { api } from '../api.js';

export default function UploadDropzone({ onUploaded }) {
  const [progress, setProgress] = useState('');
  const [errors, setErrors] = useState([]);

  // Sequential, so duplicate checks can see the files uploaded before
  async function send(fileList) {
    const files = [...fileList];
    if (progress || !files.length) return;
    const failed = [];
    for (const [i, file] of files.entries()) {
      setProgress(`Reading ${i + 1} of ${files.length}: ${file.name}`);
      const body = new FormData();
      body.append('file', file);
      try { await api('/upload', { method: 'POST', body }); await onUploaded(); }
      catch (e) { failed.push(`${file.name}: ${e.message}`); }
    }
    setErrors(failed);
    setProgress('');
  }

  return (
    <div>
      <label onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); send(e.dataTransfer.files); }}
        className="flex cursor-pointer flex-col items-center gap-2 rounded border-2 border-dashed border-teal-700 bg-white p-6 focus-within:ring-2">
        {progress ? <Loader2 className="animate-spin" /> : <Upload />}
        <span aria-live="polite">{progress || 'Drop invoices here or choose files (PDF, PNG, JPG, up to 10 MB)'}</span>
        <input type="file" multiple accept=".pdf,.png,.jpg,.jpeg" className="sr-only" disabled={!!progress}
          onChange={(e) => { send(e.target.files); e.target.value = ''; }} />
      </label>
      {errors.map((m) => <p key={m} className="text-sm text-red-800">{m}</p>)}
    </div>
  );
}
