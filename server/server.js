import 'dotenv/config';
import express from 'express';
import connectDB from './config/db.js';
import invoiceRoutes from './routes/invoiceRoutes.js';

const app = express();
app.use(express.json({ limit: '1mb' }));
// nosniff stops browsers reinterpreting an uploaded file as another type
app.use('/uploads', express.static('uploads', { setHeaders: (res) => res.set('X-Content-Type-Options', 'nosniff') }));
app.use('/api/invoices', invoiceRoutes);

// Express 5 forwards rejected async handlers here
app.use((err, req, res, next) => {
  const status = err.status || (err.name === 'MulterError' || err.name === 'CastError' ? 400 : 500);
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? 'Server error' : err.message });
});

await connectDB();
const port = process.env.PORT || 5000;
app.listen(port, () => console.log(`API on http://localhost:${port}`));
