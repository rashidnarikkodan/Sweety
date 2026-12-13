export interface SendOtpEmailInput {
  to: string;
  name: string;
  otp: string;
  expiresInMinutes: number;
}

/**
 * Port for delivering transactional emails such as OTP verification codes.
 */
export interface IEmailService {
  sendOtpEmail(input: SendOtpEmailInput): Promise<void>;
}
