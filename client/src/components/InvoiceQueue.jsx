import { useState } from 'react';
import { STATUS_STYLE } from '../api.js';

export default function InvoiceQueue({ invoices, onSelect }) {
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const rows = invoices.filter((i) => (!status || i.triageStatus === status) &&
    `${i.verifiedData.vendorName} ${i.verifiedData.invoiceNumber} ${i.fileName}`.toLowerCase().includes(search.toLowerCase()));

  return (
    <section className="rounded border bg-white">
      <div className="flex gap-2 p-3">
        <input className="input" placeholder="Search vendor, invoice number or file" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select aria-label="Filter by status" className="input max-w-48" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {Object.keys(STATUS_STYLE).map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-y bg-slate-50">
            <tr>{['Vendor', 'Invoice #', 'Date', 'Total', 'Trust', 'Status', 'Flags'].map((h) => <th key={h} className="p-2">{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map(({ _id, verifiedData: d, trustScore, triageStatus, flags, fileName }) => (
              <tr key={_id} onClick={() => onSelect(_id)} className="cursor-pointer border-b hover:bg-teal-50">
                <td className="p-2"><button className="text-left underline">{d.vendorName || fileName}</button></td>
                <td className="p-2">{d.invoiceNumber || '-'}</td>
                <td className="p-2">{d.invoiceDate || '-'}</td>
                <td className="p-2 tabular-nums">{d.currency} {d.grandTotal?.toFixed(2) ?? '-'}</td>
                <td className="p-2"><span className={`rounded-full px-2 ${trustScore >= 85 ? 'bg-green-100' : trustScore >= 50 ? 'bg-amber-100' : 'bg-red-100'}`}>{trustScore}</span></td>
                <td className="p-2"><span className={`rounded px-2 py-0.5 ${STATUS_STYLE[triageStatus]}`}>{triageStatus}</span></td>
                <td className="p-2">{flags.length}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!rows.length && <p className="p-4 text-slate-600">No invoices to show. Upload one or clear the filters.</p>}
    </section>
  );
}
