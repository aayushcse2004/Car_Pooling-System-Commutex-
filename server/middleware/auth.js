import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import { User } from '../models.js'

export const demoMode = !process.env.MONGODB_URI
export const jwtSecret = process.env.JWT_SECRET || (demoMode ? 'commutex-development-secret-key-32chars' : '')

export function requireDatabase(req, res, next) {
  if (demoMode || mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      success: false,
      message: 'This action requires MongoDB configuration.',
      requestId: res.getHeader('X-Request-Id'),
    })
  }
  next()
}

export async function authenticate(req, res, next) {
  const token = req.get('authorization')?.replace(/^Bearer\s+/i, '')
  if (demoMode) {
    if (token) {
      try {
        const payload = jwt.verify(token, jwtSecret)
        req.user = {
          id: payload.sub || 'demo-user',
          name: payload.name || 'Aarav Nair',
          role: payload.role || 'driver',
          driverVerified: true,
        }
        return next()
      } catch {
        req.user = { id: 'demo-user', name: 'Aarav Nair', role: 'driver', driverVerified: true }
        return next()
      }
    }
    req.user = { id: 'demo-user', name: 'Aarav Nair', role: 'driver', driverVerified: true }
    return next()
  }

  if (!token) return res.status(401).json({ success: false, message: 'Authentication required' })
  try {
    const payload = jwt.verify(token, jwtSecret)
    const user = await User.findById(payload.sub).select('name email role driverVerified disabledAt')
    if (!user || user.disabledAt) return res.status(401).json({ success: false, message: 'Account unavailable' })
    req.user = user
    next()
  } catch {
    res.status(401).json({ success: false, message: 'Invalid or expired session' })
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (req.user && (roles.includes(req.user.role) || req.user.role === 'admin')) {
      return next()
    }
    return res.status(403).json({ success: false, message: 'This account cannot perform that action' })
  }
}
