import { Injectable } from '@nestjs/common';
import { randomBytes, scryptSync, timingSafeEqual } from 'crypto';

@Injectable()
export class PasswordService {
  private readonly keyLength = 64;

  hash(plainPassword: string): string {
    const salt = randomBytes(16).toString('hex');
    const derivedKey = scryptSync(plainPassword, salt, this.keyLength).toString('hex');
    return `${salt}:${derivedKey}`;
  }

  verify(plainPassword: string, storedHash: string): boolean {
    const parts = storedHash.split(':');
    if (parts.length !== 2) {
      return false;
    }
    const [salt, keyHex] = parts;
    const keyBuffer = Buffer.from(keyHex, 'hex');
    const derivedBuffer = scryptSync(plainPassword, salt, this.keyLength);

    if (keyBuffer.length !== derivedBuffer.length) {
      return false;
    }

    return timingSafeEqual(keyBuffer, derivedBuffer);
  }
}
