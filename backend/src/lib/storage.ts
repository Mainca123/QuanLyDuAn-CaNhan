import fs from 'fs';
import path from 'path';
import { Storage } from '@google-cloud/storage';
import { v2 as cloudinary } from 'cloudinary';
import { Response } from 'express';

const uploadsDir = path.resolve(process.cwd(), 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

let gcsClient: Storage | null = null;

function isCloudinaryConfigured(): boolean {
  if ((process.env.STORAGE_DRIVER || 'local').toLowerCase() !== 'cloudinary') return false;
  const url = (process.env.CLOUDINARY_URL || '').trim();
  if (url && !url.includes('<')) return true;
  const name = (process.env.CLOUDINARY_CLOUD_NAME || '').trim();
  const key = (process.env.CLOUDINARY_API_KEY || '').trim();
  const secret = (process.env.CLOUDINARY_API_SECRET || '').trim();
  return Boolean(name && key && secret && !key.startsWith('<') && !secret.startsWith('<'));
}

function configureCloudinary() {
  const url = (process.env.CLOUDINARY_URL || '').trim();
  if (url && !url.includes('<')) {
    cloudinary.config({ cloudinary_url: url, secure: true });
    return;
  }
  cloudinary.config({
    cloud_name: (process.env.CLOUDINARY_CLOUD_NAME || '').trim(),
    api_key: (process.env.CLOUDINARY_API_KEY || '').trim(),
    api_secret: (process.env.CLOUDINARY_API_SECRET || '').trim(),
    secure: true,
  });
}

function isGcsConfigured(): boolean {
  if ((process.env.STORAGE_DRIVER || 'local').toLowerCase() !== 'gcs') return false;
  const bucket = (process.env.GCS_BUCKET_NAME || '').trim();
  if (!bucket || bucket.startsWith('<')) return false;
  const hasKeyFile = Boolean((process.env.GCS_KEY_FILE || '').trim());
  const hasInlineCreds = Boolean(
    (process.env.GCS_CLIENT_EMAIL || '').trim() && (process.env.GCS_PRIVATE_KEY || '').trim()
  );
  return hasKeyFile || hasInlineCreds;
}

function getGcsStorage(): Storage {
  if (gcsClient) return gcsClient;
  const projectId = (process.env.GCS_PROJECT_ID || '').trim() || undefined;
  const keyFilename = (process.env.GCS_KEY_FILE || '').trim();
  if (keyFilename) {
    gcsClient = new Storage({ projectId, keyFilename });
  } else {
    const client_email = (process.env.GCS_CLIENT_EMAIL || '').trim();
    const private_key = (process.env.GCS_PRIVATE_KEY || '').replace(/\\n/g, '\n');
    gcsClient = new Storage({
      projectId,
      credentials: { client_email, private_key },
    });
  }
  return gcsClient;
}

export async function saveUploadedImage(params: {
  buffer: Buffer;
  originalName: string;
  mimeType: string;
  ownerId: string;
}): Promise<{ url: string; storage: 'cloudinary' | 'gcs' | 'local' }> {
  const ext = path.extname(params.originalName).toLowerCase() || '.jpg';
  const safeExt = ['.jpg', '.jpeg', '.png', '.webp'].includes(ext) ? ext : '.jpg';
  const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}${safeExt}`;

  if (isCloudinaryConfigured()) {
    configureCloudinary();
    const uploadedUrl = await new Promise<string>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: `quanlyduan/${params.ownerId}`,
          resource_type: 'image',
        },
        (err, result) => {
          if (err || !result?.secure_url) reject(err || new Error('Upload Cloudinary thất bại.'));
          else resolve(result.secure_url);
        }
      );
      stream.end(params.buffer);
    });
    return { url: uploadedUrl, storage: 'cloudinary' };
  }

  if (isGcsConfigured()) {
    const bucketName = process.env.GCS_BUCKET_NAME!.trim();
    const objectKey = `uploads/${params.ownerId}/${filename}`;
    const bucket = getGcsStorage().bucket(bucketName);
    const file = bucket.file(objectKey);

    await file.save(params.buffer, {
      resumable: false,
      contentType: params.mimeType,
      metadata: { cacheControl: 'public, max-age=31536000' },
    });

    const publicRead = (process.env.GCS_PUBLIC_READ || 'false').toLowerCase() === 'true';
    if (publicRead) {
      const customBase = (process.env.GCS_PUBLIC_BASE_URL || '').trim().replace(/\/+$/, '');
      const url = customBase
        ? `${customBase}/${objectKey}`
        : `https://storage.googleapis.com/${bucketName}/${objectKey}`;
      return { url, storage: 'gcs' };
    }
    return { url: `/api/uploads/gcs/${encodeURIComponent(objectKey)}`, storage: 'gcs' };
  }

  const fullPath = path.join(uploadsDir, filename);
  await fs.promises.writeFile(fullPath, params.buffer);
  return { url: `/api/uploads/${filename}`, storage: 'local' };
}

export async function streamGcsImage(objectKey: string, res: Response): Promise<void> {
  if (!isGcsConfigured()) {
    res.status(503).json({ error: 'Google Cloud Storage chưa được cấu hình trong .env.' });
    return;
  }
  if (!objectKey.startsWith('uploads/') || objectKey.includes('..')) {
    res.status(400).json({ error: 'Đường dẫn ảnh không hợp lệ.' });
    return;
  }
  const bucketName = process.env.GCS_BUCKET_NAME!.trim();
  const file = getGcsStorage().bucket(bucketName).file(objectKey);
  const [exists] = await file.exists();
  if (!exists) {
    res.status(404).json({ error: 'Không tìm thấy ảnh trên Google Cloud Storage.' });
    return;
  }
  const [metadata] = await file.getMetadata();
  if (metadata.contentType) res.setHeader('Content-Type', metadata.contentType);
  res.setHeader('Cache-Control', 'private, max-age=3600');
  file
    .createReadStream()
    .on('error', () => {
      if (!res.headersSent) res.status(500).json({ error: 'Lỗi đọc ảnh từ Google Cloud Storage.' });
    })
    .pipe(res);
}

export function serveLocalImage(filename: string, res: Response): void {
  const safe = path.basename(filename);
  const fullPath = path.join(uploadsDir, safe);
  if (!fs.existsSync(fullPath)) {
    res.status(404).json({ error: 'Không tìm thấy tệp.' });
    return;
  }
  res.sendFile(fullPath);
}
