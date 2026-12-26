export default function StatsBar({ invoices }) {
  const count = (s) => invoices.filter((i) => i.triageStatus === s).length;
  // Totals are kept per currency; adding GBP to EUR would be meaningless
  const totals = {};
  invoices.filter((i) => i.triageStatus === 'APPROVED').forEach((i) => {
    const c = i.verifiedData.currency || '?';
    totals[c] = (totals[c] || 0) + (i.verifiedData.grandTotal || 0);
  });
  const value = Object.entries(totals).map(([c, v]) => `${c} ${v.toFixed(2)}`).join(', ') || '0.00';
  const stats = [['Total invoices', invoices.length], ['Ready to approve', count('READY')],
    ['Needs review', count('NEEDS_REVIEW')], ['Flagged or duplicate', count('FLAGGED')], ['Approved value', value]];
  return (
    <dl className="grid grid-cols-2 divide-x rounded border bg-white md:grid-cols-5">
      {stats.map(([label, v]) => (
        <div key={label} className="p-3">
          <dt className="text-sm text-slate-600">{label}</dt>
          <dd className="text-xl font-semibold tabular-nums">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
