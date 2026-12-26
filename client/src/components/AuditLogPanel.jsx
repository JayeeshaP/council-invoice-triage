const show = (v) => (v === null || v === undefined ? 'empty' : typeof v === 'object' ? JSON.stringify(v) : String(v));

export default function AuditLogPanel({ entries }) {
  return (
    <details className="rounded border p-2" open>
      <summary className="font-semibold">Audit log</summary>
      <ul className="mt-2 space-y-1 text-sm">
        {[...entries].reverse().map((e, i) => (
          <li key={i} className="break-words border-b pb-1">
            <time className="text-slate-500">{new Date(e.timestamp).toLocaleString()}</time>{' '}
            <strong>{e.action}</strong>{' '}
            {e.field && <>{e.field}: {show(e.oldValue)} changed to {show(e.newValue)}</>} {e.note}
          </li>
        ))}
      </ul>
    </details>
  );
}
