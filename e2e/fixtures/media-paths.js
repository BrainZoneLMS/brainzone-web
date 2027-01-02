import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WORKSPACE_ROOT = path.resolve(__dirname, '..', '..', '..');

export const SAMPLE_THUMB_PNG = path.join(__dirname, 'sample-thumb.png');
export const SAMPLE_DOC_PDF = path.join(__dirname, 'sample-doc.pdf');
export const SAMPLE_VIDEO_MP4 = path.join(WORKSPACE_ROOT, 'sample_videos_manual', '08_apache_kafka_eda.mp4');

export function ensureMediaFixtureExists(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Thiếu fixture media cho E2E: ${filePath}`);
  }
  return filePath;
}
