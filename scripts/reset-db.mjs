import * as path from 'path';
import { fileURLToPath } from 'url';
import * as dotenv from 'dotenv';
import mongoose from 'mongoose';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config();

/**
 * Deletes all non-admin application data across collections while keeping
 * any existing private ADMIN account intact.
 */
async function main() {
  const mongoUri =
    process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/anstay';

  const conn = await mongoose
    .createConnection(mongoUri, { serverSelectionTimeoutMS: 10000 })
    .asPromise();

  try {
    const collectionsToClear = [
      'refresh_tokens',
      'homestays',
      'bookings',
      'reviews',
      'notifications',
      'conversations',
      'messages',
      'payments',
    ];

    for (const name of collectionsToClear) {
      const res = await conn.collection(name).deleteMany({});
      console.log(`Cleared ${name}: ${res.deletedCount} documents`);
    }

    const userRes = await conn
      .collection('users')
      .deleteMany({ role: { $ne: 'ADMIN' } });
    console.log(
      `Cleared non-admin users: ${userRes.deletedCount} documents (ADMIN preserved)`
    );
  } finally {
    await conn.close();
  }
}

main().catch((err) => {
  console.error('Lỗi khi làm sạch cơ sở dữ liệu:', err.message);
  process.exit(1);
});
