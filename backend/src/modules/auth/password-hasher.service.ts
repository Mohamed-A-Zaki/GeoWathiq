import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as argon2 from 'argon2';
import { randomBytes } from 'node:crypto';
import type { AppConfig } from '../../config/configuration';

export interface Argon2Parameters {
  memoryKib: number;
  timeCost: number;
  parallelism: number;
  hashLength: number;
  saltLength: number;
}

/**
 * Argon2id password hashing and constant-time verification (TDR-018). All
 * parameters come from validated configuration; no secret or salt is
 * hard-coded. The plain text password only lives for the call duration.
 */
@Injectable()
export class PasswordHasher {
  private readonly parameters: Argon2Parameters;
  private dummyHash: Promise<string> | null = null;

  constructor(configService: ConfigService) {
    const config = configService.getOrThrow<AppConfig>('app');
    this.parameters = {
      memoryKib: config.argon2MemoryKib,
      timeCost: config.argon2TimeCost,
      parallelism: config.argon2Parallelism,
      hashLength: config.argon2HashLength,
      saltLength: config.argon2SaltLength,
    };
  }

  getParameters(): Readonly<Argon2Parameters> {
    return this.parameters;
  }

  async hash(password: string): Promise<string> {
    return argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost: this.parameters.memoryKib,
      timeCost: this.parameters.timeCost,
      parallelism: this.parameters.parallelism,
      hashLength: this.parameters.hashLength,
      salt: randomBytes(this.parameters.saltLength),
    });
  }

  async verify(encodedHash: string, password: string): Promise<boolean> {
    try {
      return await argon2.verify(encodedHash, password);
    } catch {
      return false;
    }
  }

  /**
   * Performs the same verification work for an unknown username so a failed
   * lookup does not skip password verification entirely. Always returns false.
   */
  async verifyUnknown(password: string): Promise<false> {
    if (!this.dummyHash) {
      this.dummyHash = this.hash(randomBytes(32).toString('hex'));
    }

    const hash = await this.dummyHash;
    await this.verify(hash, password);
    return false;
  }
}
