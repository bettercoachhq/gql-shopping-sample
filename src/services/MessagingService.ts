// @ts-ignore
import AfricasTalking from 'africastalking'
import dayjs from 'dayjs'
// import formData from 'form-data'
// import Mailgun from 'mailgun.js'
import otpGenerator from 'otp-generator'
import UserModel from '../entities/User'
import { handleErrorResponse } from '../utils/graphql'
import nodemailer, { Transporter } from 'nodemailer'

export class MessagingService {
  // --- Optional: Mailgun Client Setup ---
  // private readonly mgClient
  // private readonly mgDomain: string = process.env.MAILGUN_DOMAIN!

  private readonly africaSmsClient
  private readonly otpStore = new Map<string, { otp: string; expiresAt: number }>()
  private readonly defaultMailer: Transporter

  constructor() {
    // --- Initialize Mailgun (Commented) ---
    /*
    const mailgun = new Mailgun(formData)
    this.mgClient = mailgun.client({
      username: process.env.MAILGUN_USERNAME!,
      key: process.env.MAILGUN_API_KEY!,
    })
    */

    // Initialize Africa's Talking
    const africaCredentials = {
      apiKey: process.env.AT_API_KEY!,
      username: process.env.AT_USERNAME!,
    }

    this.africaSmsClient = AfricasTalking(africaCredentials).SMS

    // Default Nodemailer Client
    this.defaultMailer = this.createTransporter({
      user: process.env.MAIL_USERNAME!,
      pass: process.env.MAIL_PASSWORD!,
    })
  }

  private createTransporter(auth: { user: string; pass: string }): Transporter {
    return nodemailer.createTransport({
      host: process.env.SMTP_SERVER!,
      port: 587,
      secure: false,
      auth,
    })
  }

  private generateOtp(length = 5): string {
    return otpGenerator.generate(length, {
      upperCaseAlphabets: false,
      specialChars: false,
      lowerCaseAlphabets: false,
      digits: true,
    })
  }

  async sendLoginOtpEmail(email: string): Promise<string> {
    try {
      const now = dayjs()
      const existingUser = await UserModel.findOne({ email }).select('lastOtpSentAt')

      if (
        existingUser?.lastOtpSentAt &&
        now.diff(dayjs(existingUser.lastOtpSentAt), 'seconds') < 30
      ) {
        const secondsLeft =
          30 - now.diff(dayjs(existingUser.lastOtpSentAt), 'seconds')
        throw handleErrorResponse(
          400,
          `Please wait ${secondsLeft} seconds before requesting a new OTP.`,
        )
      }

      const otp = this.generateOtp()
      const otpExpiresAt = now.add(5, 'minutes').toDate()

      const user = await UserModel.findOneAndUpdate(
        { email },
        {
          otp,
          otpExpiresAt,
          lastOtpSentAt: now.toDate(),
          displayName: email.split('@')[0],
          provider: 'email',
          emailVerified: false,
        },
        { new: true, upsert: true },
      )

      if (!user) throw handleErrorResponse(404, 'User not found')

      const emailBody = `
        <html>
          <body>
            <p>Hi there,</p>
            <p>Your login code is: <strong>${otp}</strong></p>
            <p>This code will expire in 5 minutes. If you didn’t request it, please ignore this message.</p>
          </body>
        </html>
      `

      await this.defaultMailer.sendMail({
        from: `Shopi<${process.env.MAIL_USERNAME}>`,
        to: email,
        subject: 'Your Login Code',
        html: emailBody,
      })

      return 'OTP email sent successfully'
    } catch (error) {
      console.error('Failed to send OTP email:', error)
      throw handleErrorResponse(500, 'Failed to send OTP email')
    }
  }

  private formatPhoneNumber(phoneNumber: string): string {
    const cleaned = phoneNumber.replace(/\D/g, '')

    if (cleaned.startsWith('0') && cleaned.length === 10) {
      return `+254${cleaned.slice(1)}`
    }

    if (cleaned.startsWith('254') && cleaned.length === 12) {
      return `+${cleaned}`
    }

    throw new Error('Invalid phone number format. Please use 07XXXXXXXX.')
  }

  async sendLoginOtpSms(phoneNumber: string): Promise<string> {
    const formattedPhone = this.formatPhoneNumber(phoneNumber)

    try {
      const otp = this.generateOtp()
      const expiresAt = Date.now() + 5 * 60 * 1000 // 5 minutes

      this.otpStore.set(phoneNumber, { otp, expiresAt })

      const message = `Your Shopi verification code is: ${otp}. It’s valid for the next 5 minutes. Do not share this code with anyone.`

      const response = await this.africaSmsClient.send({
        to: [formattedPhone],
        message,
      } as any)

      console.log(`OTP SMS sent to ${phoneNumber}`, JSON.stringify(response))

      return 'OTP sent successfully'
    } catch (error) {
      console.error('Failed to send OTP SMS:', error)
      throw error
    }
  }

  // --- Mailgun Version (Commented for future use) ---
  /*
  async sendLoginOtpEmailViaMailgun(email: string): Promise<string> {
    try {
      const otp = this.generateOtp()
      const emailBody = `...`

      await this.mgClient.messages.create(this.mgDomain, {
        subject: 'Your Login Code',
        to: email,
        from: 'Shopi <noreply@shopi.co.ke>',
        html: emailBody,
      })

      return `OTP email sent successfully`
    } catch (error) {
      console.error('Failed to send OTP email via Mailgun:', error)
      throw handleErrorResponse(500, 'Failed to send OTP email')
    }
  }
  */
}
