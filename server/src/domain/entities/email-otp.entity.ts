export interface EmailOtpProps {
  id: string;
  userId: string;
  otpHash: string;
  expiresAt: Date;
  attempts: number;
  consumedAt: Date | null;
  createdAt: Date;
}

/**
 * Domain entity representing an email verification OTP record.
 */
export class EmailOtp {
  constructor(private readonly props: EmailOtpProps) {}

  get id(): string {
    return this.props.id;
  }

  get userId(): string {
    return this.props.userId;
  }

  get otpHash(): string {
    return this.props.otpHash;
  }

  get expiresAt(): Date {
    return this.props.expiresAt;
  }

  get attempts(): number {
    return this.props.attempts;
  }

  get consumedAt(): Date | null {
    return this.props.consumedAt;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  isConsumed(): boolean {
    return this.props.consumedAt !== null;
  }

  isExpired(referenceDate: Date = new Date()): boolean {
    return this.props.expiresAt.getTime() <= referenceDate.getTime();
  }

  hasExceededAttempts(maxAttempts: number): boolean {
    return this.props.attempts >= maxAttempts;
  }

  incrementAttempts(): void {
    this.props.attempts += 1;
  }

  consume(consumedAt: Date = new Date()): void {
    this.props.consumedAt = consumedAt;
  }
}
