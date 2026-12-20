import { Injectable } from '@nestjs/common';

/** Injectable clock so session and throttling tests can control time. */
@Injectable()
export class AuthClock {
  now(): Date {
    return new Date();
  }
}
