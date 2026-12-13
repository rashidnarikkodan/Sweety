import nodemailer, { type Transporter } from "nodemailer";
import type {
  IEmailService,
  SendOtpEmailInput,
} from "../../application/interfaces/email-service.interface";

export interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
  nodeEnv: string;
}

/**
 * Nodemailer-backed email service with local console fallback when SMTP is unconfigured.
 */
export class NodemailerEmailService implements IEmailService {
  private readonly transporter: Transporter | null;
  private readonly fromAddress: string;

  constructor(private readonly config: SmtpConfig) {
    const normalizedPass = config.pass.replace(/\s+/g, "");
    this.fromAddress =
      config.user && (!config.from || config.from.includes(".local"))
        ? `Sweety <${config.user}>`
        : config.from;

    this.transporter = config.host
      ? nodemailer.createTransport({
          host: config.host,
          port: config.port,
          secure: config.secure,
          auth: config.user
            ? {
                user: config.user,
                pass: normalizedPass,
              }
            : undefined,
        })
      : null;
  }

  async sendOtpEmail({
    to,
    name,
    otp,
    expiresInMinutes,
  }: SendOtpEmailInput): Promise<void> {
    if (!this.transporter) {
      if (this.config.nodeEnv !== "test") {
        console.info(
          `[OTP DEV FALLBACK] Verification code for ${to}: ${otp} (expires in ${expiresInMinutes}m)`,
        );
      }
      return;
    }

    await this.transporter.sendMail({
      from: this.fromAddress,
      to,
      subject: "Verify your Sweety account",
      text: `Hi ${name},\n\nYour Sweety verification code is: ${otp}\n\nThis code expires in ${expiresInMinutes} minutes.\n`,
      html: `
        <div style="font-family: Inter, Arial, sans-serif; color: #0f2422; line-height: 1.5;">
          <h2 style="margin-bottom: 8px;">Verify your Sweety account</h2>
          <p>Hi ${name},</p>
          <p>Use the 6-digit verification code below to activate your account:</p>
          <p style="font-size: 28px; font-weight: 700; letter-spacing: 6px; color: #0f8272; margin: 20px 0;">
            ${otp}
          </p>
          <p style="color: #526a67; font-size: 13px;">
            This code expires in ${expiresInMinutes} minutes. If you did not create a Sweety account, you can ignore this email.
          </p>
        </div>
      `,
    });
  }
}
