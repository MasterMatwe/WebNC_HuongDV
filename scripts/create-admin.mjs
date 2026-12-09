import { randomBytes, randomUUID, scryptSync } from 'crypto';
import * as path from 'path';
import * as readline from 'readline';
import { fileURLToPath } from 'url';
import * as dotenv from 'dotenv';
import mongoose from 'mongoose';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config();

function hashPassword(plainPassword) {
  const salt = randomBytes(16).toString('hex');
  const derivedKey = scryptSync(plainPassword, salt, 64).toString('hex');
  return `${salt}:${derivedKey}`;
}

function askText(question) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

function askHidden(question) {
  return new Promise((resolve) => {
    const stdin = process.stdin;
    const stdout = process.stdout;
    stdout.write(question);

    if (!stdin.isTTY) {
      const rl = readline.createInterface({ input: stdin, output: stdout });
      rl.question('', (ans) => {
        rl.close();
        resolve(ans.trim());
      });
      return;
    }

    let value = '';
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');

    const onData = (char) => {
      if (char === '\r' || char === '\n' || char === '\u0004') {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.removeListener('data', onData);
        stdout.write('\n');
        resolve(value);
      } else if (char === '\u0003') {
        stdin.setRawMode(false);
        process.exit(1);
      } else if (char === '\u007f' || char === '\b') {
        if (value.length > 0) {
          value = value.slice(0, -1);
          stdout.write('\b \b');
        }
      } else {
        value += char;
        stdout.write('*');
      }
    };

    stdin.on('data', onData);
  });
}

async function main() {
  const mongoUri =
    process.env.AUTH_MONGO_URI ||
    process.env.MONGODB_URI ||
    'mongodb://127.0.0.1:27017/anstay';

  let username = process.env.ADMIN_USERNAME?.trim() || '';
  let password = process.env.ADMIN_PASSWORD || '';
  let fullName = process.env.ADMIN_FULL_NAME?.trim() || 'Quản trị viên Hệ thống';
  let email = process.env.ADMIN_EMAIL?.trim() || '';

  if (!username) {
    username = await askText('Nhập tên đăng nhập Admin (riêng tư): ');
  }
  if (!username || username.length < 3) {
    console.error('Lỗi: Tên đăng nhập Admin phải có ít nhất 3 ký tự.');
    process.exit(1);
  }

  if (!password) {
    password = await askHidden('Nhập mật khẩu Admin (tối thiểu 8 ký tự): ');
    const confirm = await askHidden('Nhập lại mật khẩu Admin: ');
    if (password !== confirm) {
      console.error('Lỗi: Mật khẩu xác nhận không khớp.');
      process.exit(1);
    }
  }
  if (password.length < 8) {
    console.error('Lỗi: Mật khẩu Admin phải có ít nhất 8 ký tự.');
    process.exit(1);
  }

  if (!email && process.stdin.isTTY && !process.env.ADMIN_USERNAME) {
    email = await askText('Email Admin (có thể bỏ trống): ');
  }

  const conn = await mongoose
    .createConnection(mongoUri, { serverSelectionTimeoutMS: 10000 })
    .asPromise();

  try {
    const users = conn.collection('users');
    await users.createIndex({ id: 1 }, { unique: true });
    await users.createIndex({ normalizedUsername: 1 }, { unique: true });

    const normalizedUsername = username.toLowerCase();
    const now = new Date().toISOString();
    const passwordHash = hashPassword(password);

    const existing = await users.findOne({ normalizedUsername });
    if (existing) {
      await users.updateOne(
        { _id: existing._id },
        {
          $set: {
            fullName,
            ...(email
              ? { email, normalizedEmail: email.toLowerCase() }
              : {}),
            passwordHash,
            role: 'ADMIN',
            updatedAt: now,
          },
        }
      );
      console.log('Đã cập nhật mật khẩu & quyền ADMIN trong MongoDB thành công.');
    } else {
      await users.insertOne({
        id: `usr_admin_${randomUUID().slice(0, 8)}`,
        username,
        normalizedUsername,
        fullName,
        ...(email ? { email, normalizedEmail: email.toLowerCase() } : {}),
        passwordHash,
        role: 'ADMIN',
        oauthAccounts: [],
        createdAt: now,
        updatedAt: now,
      });
      console.log('Đã khởi tạo tài khoản ADMIN riêng tư trong MongoDB thành công.');
    }
  } finally {
    await conn.close();
  }
}

main().catch((err) => {
  console.error('Không thể khởi tạo tài khoản Admin trong MongoDB:', err.message);
  process.exit(1);
});
