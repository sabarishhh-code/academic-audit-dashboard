import { initDatabase } from './db.js';
import { saveBatch, bulkSaveStudents, getAllBatches, getAllStudents } from './repository.js';
import { DEFAULT_BATCHES, INITIAL_STUDENTS } from '../src/data/mockData.js';

console.log('🚀 Initializing database...');
initDatabase();

console.log('📦 Seeding default batches...');
for (const b of DEFAULT_BATCHES) {
  saveBatch(b);
}

console.log(`👨‍🎓 Seeding ${INITIAL_STUDENTS.length} initial students...`);
bulkSaveStudents(INITIAL_STUDENTS, '2024-2028', {
  filename: 'initial_seed_gazette.xlsx',
  uploadedBy: 'System Initializer',
  semesterNumber: 4
});

const batches = getAllBatches();
const students = getAllStudents();

console.log(`✅ Database successfully initialized!`);
console.log(`📊 Batches count: ${batches.length}`);
console.log(`📊 Students count: ${students.length}`);
