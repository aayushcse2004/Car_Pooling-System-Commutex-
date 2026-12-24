import crypto from 'node:crypto'
import { Notification } from '../models.js'

const demoNotifications = [
  {
    id: 'demo-notif-1',
    recipient: 'demo-user',
    title: 'Ride Confirmed!',
    message: 'Your seat request for Kondapur → HITEC City at 08:20 was confirmed by Dev.',
    type: 'booking_confirmed',
    read: false,
    createdAt: new Date(Date.now() - 3600000).toISOString(),
    link: '#passenger-dashboard',
  },
  {
    id: 'demo-notif-2',
    recipient: 'demo-user',
    title: 'New Booking Request',
    message: 'Priya requested 1 seat on your 08:45 Gachibowli → Financial District commute.',
    type: 'booking_request',
    read: false,
    createdAt: new Date(Date.now() - 7200000).toISOString(),
    link: '#driver-dashboard',
  },
  {
    id: 'demo-notif-3',
    recipient: 'demo-user',
    title: 'Commute Circle Active',
    message: 'Your Kondapur → HITEC City circle schedule starts tomorrow at 08:00.',
    type: 'system',
    read: true,
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    link: '#circles',
  },
]

export async function createNotification({ recipient, title, message, type = 'system', link = '' }, demoMode = false) {
  const notif = {
    id: `notif-${crypto.randomUUID()}`,
    recipient: String(recipient),
    title,
    message,
    type,
    read: false,
    link,
    createdAt: new Date().toISOString(),
  }

  demoNotifications.unshift(notif)

  if (!demoMode) {
    try {
      await Notification.create({
        recipient,
        title,
        message,
        type,
        link,
      })
    } catch (err) {
      console.warn('Could not persist notification to MongoDB:', err.message)
    }
  }

  return notif
}

export async function getNotifications(userId, demoMode = false) {
  if (demoMode) {
    return demoNotifications.filter((n) => n.recipient === 'demo-user' || n.recipient === String(userId))
  }
  try {
    const list = await Notification.find({ recipient: userId }).sort({ createdAt: -1 }).limit(30)
    return list
  } catch {
    return demoNotifications
  }
}

export async function markNotificationRead(id, userId, demoMode = false) {
  if (demoMode) {
    const found = demoNotifications.find((n) => n.id === id)
    if (found) found.read = true
    return { success: true }
  }
  try {
    await Notification.updateOne({ _id: id, recipient: userId }, { $set: { read: true } })
    return { success: true }
  } catch (err) {
    return { success: false, error: err.message }
  }
}
