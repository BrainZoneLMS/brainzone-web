import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env.e2e') });

export const E2E_CONFIG = {
  baseUrl: process.env.E2E_BASE_URL || 'http://localhost:5173',
  apiGatewayUrl: (process.env.E2E_API_GATEWAY_URL || 'http://localhost:8080').replace(/\/+$/, ''),
  mailpitUrl: (process.env.E2E_MAILPIT_URL || 'http://localhost:8025').replace(/\/+$/, ''),
  studentEmail: process.env.E2E_STUDENT_EMAIL || 'student@test.com',
  studentPassword: process.env.E2E_STUDENT_PASSWORD || '',
  instructorEmail: process.env.E2E_INSTRUCTOR_EMAIL || 'instructor@test.com',
  instructorPassword: process.env.E2E_INSTRUCTOR_PASSWORD || '',
  adminEmail: process.env.E2E_ADMIN_EMAIL || 'admin@test.com',
  adminPassword: process.env.E2E_ADMIN_PASSWORD || '',
  courseId: process.env.E2E_COURSE_ID || 'e5c5924c-5d05-4177-9aa2-de7ef1ee1e85',
  quizId: process.env.E2E_QUIZ_ID || '',
  certUuid: process.env.E2E_CERT_UUID || 'd9b18924-0305-4f19-b2ae-92dac47b5ac3',
  freshStudentEmail: process.env.E2E_FRESH_STUDENT_EMAIL || '',
  freshStudentPassword: process.env.E2E_FRESH_STUDENT_PASSWORD || ''
};

export const INVALID_CERT_UUID = '00000000-0000-0000-0000-000000000000';
