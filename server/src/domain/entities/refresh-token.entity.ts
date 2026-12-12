export interface RefreshTokenProps {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  revokedAt: Date | null;
  createdAt: Date;
}

/**
 * Domain entity representing a persisted refresh token.
 */
export class RefreshToken {
  constructor(private readonly props: RefreshTokenProps) {}

  get id(): string {
    return this.props.id;
  }

  get userId(): string {
    return this.props.userId;
  }

  get tokenHash(): string {
    return this.props.tokenHash;
  }

  get expiresAt(): Date {
    return this.props.expiresAt;
  }

  get revokedAt(): Date | null {
    return this.props.revokedAt;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  isRevoked(): boolean {
    return this.props.revokedAt !== null;
  }

  isExpired(referenceDate: Date = new Date()): boolean {
    return this.props.expiresAt.getTime() <= referenceDate.getTime();
  }

  isActive(referenceDate: Date = new Date()): boolean {
    return !this.isRevoked() && !this.isExpired(referenceDate);
  }

  revoke(revokedAt: Date = new Date()): void {
    this.props.revokedAt = revokedAt;
  }
}
