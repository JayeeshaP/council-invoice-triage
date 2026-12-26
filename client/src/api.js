/** fetch wrapper that surfaces the server's error message. */
export async function api(path, { method = 'GET', body } = {}) {
  const isForm = body instanceof FormData;
  const res = await fetch(`/api/invoices${path}`, {
    method,
    headers: body && !isForm ? { 'Content-Type': 'application/json' } : undefined,
    body: body && !isForm ? JSON.stringify(body) : body,
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Cannot reach the server');
  return data;
}

export const STATUS_STYLE = {
  READY: 'bg-green-100 text-green-900', NEEDS_REVIEW: 'bg-amber-100 text-amber-900',
  FLAGGED: 'bg-red-100 text-red-900', APPROVED: 'bg-blue-100 text-blue-900',
};
