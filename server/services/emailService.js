import crypto from 'node:crypto'
import { EmailVerificationToken, User } from '../models.js'

/**
 * CommuteX Email Verification Service
 * Issues cryptographically secure, one-time verification tokens with rate-limiting
 * and persists tokens/status to MongoDB when configured.
 */

const demoVerificationTokens = new Map()
const rateLimitTracker = new Map()

export function generateVerificationToken(userId, email) {
  const now = Date.now()
  const key = String(userId)

  const lastRequest = rateLimitTracker.get(key)
  if (lastRequest && (now - lastRequest) < 120 * 1000) {
    const waitSeconds = Math.ceil((120 * 1000 - (now - lastRequest)) / 1000)
    throw new Error(`Verification rate limit exceeded. Please wait ${waitSeconds}s before requesting a new token.`)
  }

  rateLimitTracker.set(key, now)

  const rawToken = crypto.randomBytes(32).toString('hex')
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex')
  const expiresAt = new Date(now + 24 * 60 * 60 * 1000).toISOString()

  const record = {
    userId: key,
    email,
    tokenHash,
    expiresAt,
    used: false,
    createdAt: new Date(now).toISOString(),
  }

  demoVerificationTokens.set(tokenHash, record)

  return {
    rawToken,
    tokenHash,
    expiresAt,
    verificationLink: `/verify-email?token=${rawToken}&userId=${encodeURIComponent(key)}`,
  }
}

export function verifyEmailToken(rawToken) {
  if (!rawToken || typeof rawToken !== 'string') {
    throw new Error('Valid verification token is required')
  }

  const tokenHash = crypto.createHash('sha256').update(rawToken.trim()).digest('hex')
  const record = demoVerificationTokens.get(tokenHash)

  if (!record) {
    throw new Error('Invalid or non-existent verification token')
  }

  if (record.used) {
    throw new Error('This verification token has already been used')
  }

  if (new Date(record.expiresAt).getTime() < Date.now()) {
    throw new Error('Verification token has expired. Please request a new verification email.')
  }

  record.used = true
  record.verifiedAt = new Date().toISOString()

  return {
    success: true,
    userId: record.userId,
    email: record.email,
    verifiedAt: record.verifiedAt,
  }
}

export async function issueEmailVerification(userId, email, demoMode = false) {
  const tokenInfo = generateVerificationToken(userId, email)
  if (!demoMode) {
    await EmailVerificationToken.create({
      user: userId,
      tokenHash: tokenInfo.tokenHash,
      expiresAt: new Date(tokenInfo.expiresAt),
      used: false,
    })
  }
  return {
    rawToken: tokenInfo.rawToken,
    expiresAt: tokenInfo.expiresAt,
    verificationLink: tokenInfo.verificationLink,
    deliveryConfigured: Boolean(process.env.SMTP_HOST && process.env.SMTP_USER),
  }
}

export async function confirmEmailVerification(rawToken, demoMode = false) {
  if (demoMode) return verifyEmailToken(rawToken)
  if (!rawToken || typeof rawToken !== 'string') {
    throw new Error('Valid verification token is required')
  }
  const tokenHash = crypto.createHash('sha256').update(rawToken.trim()).digest('hex')
  const record = await EmailVerificationToken.findOne({ tokenHash })
  if (!record) throw new Error('Invalid or non-existent verification token')
  if (record.used) throw new Error('This verification token has already been used')
  if (new Date(record.expiresAt).getTime() < Date.now()) {
    throw new Error('Verification token has expired. Please request a new verification email.')
  }
  record.used = true
  await record.save()
  await User.updateOne({ _id: record.user }, { $set: { emailVerified: true } })
  return {
    success: true,
    userId: String(record.user),
    verifiedAt: new Date().toISOString(),
  }
}

export function getEmailVerificationTemplate(userName, verificationUrl) {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Verify your CommuteX Account</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #0f172a; color: #f8fafc; padding: 40px 20px; }
    .card { max-width: 520px; margin: 0 auto; background-color: #1e293b; border-radius: 16px; border: 1px solid #334155; padding: 32px; }
    .brand { color: #10b981; font-weight: 800; font-size: 20px; margin-bottom: 24px; }
    .btn { display: inline-block; background-color: #10b981; color: #022c22; font-weight: 700; text-decoration: none; padding: 12px 24px; border-radius: 10px; margin: 24px 0; }
    .footer { font-size: 11px; color: #64748b; margin-top: 24px; border-top: 1px solid #334155; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="brand">CommuteX</div>
    <h2>Verify your commuter account</h2>
    <p>Hi ${userName || 'there'},</p>
    <p>Welcome to CommuteX Hyderabad! Please verify your email address to unlock verified corridor carpooling, instant seat bookings, and commute circles.</p>
    <a href="${verificationUrl}" class="btn">Verify Email Address</a>
    <p style="font-size: 12px; color: #94a3b8;">This secure link expires in 24 hours and can only be used once.</p>
    <div class="footer">
      CommuteX Platform • Hyderabad Tech Corridors • Built for safe, verified shared mobility.
    </div>
  </div>
</body>
</html>
  `.trim()
}
