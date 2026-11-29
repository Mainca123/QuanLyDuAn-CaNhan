import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { authRouter } from './routes/auth';
import { adminRouter } from './routes/admin';
import { contractorRouter } from './routes/contractor';
import { serveLocalImage, streamGcsImage } from './lib/storage';

const app = express();
const PORT = Number(process.env.PORT || 4000);
const origins = (process.env.CORS_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(cors({ origin: origins, credentials: true }));
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// Image retrieval endpoints (work directly in <img src="..."> on Web & Flutter)
app.get('/api/uploads/gcs/:key', async (req, res) => {
  const objectKey = decodeURIComponent(req.params.key);
  await streamGcsImage(objectKey, res);
});
app.get('/api/uploads/:filename', (req, res) => {
  serveLocalImage(req.params.filename, res);
});

app.use('/api/auth', authRouter);
app.use('/api/admin', adminRouter);
app.use('/api', contractorRouter);

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err);
  res.status(500).json({ error: 'Lỗi hệ thống. Vui lòng thử lại.' });
});

app.listen(PORT, () => {
  console.log(`QuanLyDuAn Backend listening on http://localhost:${PORT}`);
});
