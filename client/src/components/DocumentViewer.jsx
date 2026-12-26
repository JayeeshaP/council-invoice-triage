import { useState } from 'react';
import { ZoomIn, ZoomOut } from 'lucide-react';

export default function DocumentViewer({ url, mimeType, name }) {
  const [zoom, setZoom] = useState(1);
  const size = { width: `${zoom * 100}%` };
  return (
    <section className="rounded border bg-white">
      <div className="flex items-center gap-2 border-b p-2">
        <button className="btn" aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))}><ZoomOut size={16} /></button>
        <span className="text-sm tabular-nums">{zoom * 100}%</span>
        <button className="btn" aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(3, z + 0.25))}><ZoomIn size={16} /></button>
        <a className="ml-auto text-sm underline" href={url} target="_blank" rel="noreferrer">Open original</a>
      </div>
      <div className="h-[75vh] overflow-auto">
        {mimeType === 'application/pdf'
          ? <iframe title={name} src={url} style={{ ...size, height: `${zoom * 100}%` }} />
          : <img alt={name} src={url} style={{ ...size, maxWidth: 'none' }} />}
      </div>
    </section>
  );
}
