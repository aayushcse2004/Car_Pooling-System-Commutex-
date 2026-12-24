import { DriverProfile, User } from '../models.js'

const demoProfiles = [
  {
    id: 'demo-driver-1',
    userId: 'demo-driver-1',
    userName: 'Mira Shah',
    licenseNumber: 'TS09-2023-009871',
    vehicleModel: 'Hyundai i20',
    vehicleNumber: 'TS 09 EZ 4512',
    vehicleRegistration: 'TS 09 EZ 4512',
    vehicleColor: 'Silver',
    status: 'verified',
    verificationStatus: 'verified',
    verifiedAt: new Date(Date.now() - 30 * 86400000).toISOString(),
    documentUrl: 'https://docs.commutex.local/license-sample-1.pdf',
  },
  {
    id: 'demo-driver-2',
    userId: 'demo-driver-2',
    userName: 'Dev Menon',
    licenseNumber: 'TS07-2022-004419',
    vehicleModel: 'Honda City',
    vehicleNumber: 'TS 07 FA 1289',
    vehicleRegistration: 'TS 07 FA 1289',
    vehicleColor: 'White',
    status: 'verified',
    verificationStatus: 'verified',
    verifiedAt: new Date(Date.now() - 60 * 86400000).toISOString(),
    documentUrl: 'https://docs.commutex.local/license-sample-2.pdf',
  },
  {
    id: 'demo-user',
    userId: 'demo-user',
    userName: 'Aarav Nair',
    licenseNumber: 'TS08-2024-001234',
    vehicleModel: 'Tata Nexon',
    vehicleNumber: 'TS 08 HG 8821',
    vehicleRegistration: 'TS 08 HG 8821',
    vehicleColor: 'Deep Blue',
    status: 'pending',
    verificationStatus: 'pending',
    verifiedAt: null,
    documentUrl: 'https://docs.commutex.local/license-sample-3.pdf',
  },
]

function formatProfile(doc) {
  if (!doc) return null
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc }
  const id = String(plain._id || plain.id || plain.userId || '')
  const vehicleNo = plain.vehicleNumber || plain.vehicleRegistration || ''
  const statusVal = plain.verificationStatus || plain.status || 'unverified'
  return {
    ...plain,
    id,
    userId: String(plain.user?._id || plain.user || plain.userId || id),
    userName: plain.user?.name || plain.userName || 'Driver Candidate',
    vehicleNumber: vehicleNo,
    vehicleRegistration: vehicleNo,
    status: statusVal,
    verificationStatus: statusVal,
  }
}

export async function submitDriverVerification(userId, { licenseNumber, vehicleModel, vehicleNumber, vehicleRegistration, vehicleColor, documentUrl }, demoMode = false) {
  const regNo = String(vehicleNumber || vehicleRegistration || '').trim()
  if (!licenseNumber?.trim() || !vehicleModel?.trim() || !regNo) {
    throw new Error('License number, vehicle registration, and vehicle model are required.')
  }

  if (demoMode) {
    let existing = demoProfiles.find((p) => p.userId === userId || p.userId === 'demo-user')
    if (existing) {
      existing.licenseNumber = licenseNumber.trim()
      existing.vehicleModel = vehicleModel.trim()
      existing.vehicleNumber = regNo
      existing.vehicleRegistration = regNo
      existing.vehicleColor = vehicleColor
      existing.documentUrl = documentUrl || existing.documentUrl
      existing.status = 'pending'
      existing.verificationStatus = 'pending'
      existing.rejectionReason = null
    } else {
      existing = {
        id: userId,
        userId,
        userName: 'Aarav Nair',
        licenseNumber: licenseNumber.trim(),
        vehicleModel: vehicleModel.trim(),
        vehicleNumber: regNo,
        vehicleRegistration: regNo,
        vehicleColor,
        status: 'pending',
        verificationStatus: 'pending',
        documentUrl: documentUrl || 'https://docs.commutex.local/license-sample.pdf',
        verifiedAt: null,
      }
      demoProfiles.unshift(existing)
    }
    return formatProfile(existing)
  }

  const profile = await DriverProfile.findOneAndUpdate(
    { user: userId },
    {
      $set: {
        licenseNumber: licenseNumber.trim(),
        vehicleModel: vehicleModel.trim(),
        vehicleNumber: regNo,
        vehicleColor: vehicleColor ? vehicleColor.trim() : '',
        documentUrl: documentUrl ? documentUrl.trim() : '',
        verificationStatus: 'pending',
        rejectionReason: null,
      },
    },
    { new: true, upsert: true },
  )
  return formatProfile(profile)
}

export async function getVerificationStatus(userId, demoMode = false) {
  if (demoMode) {
    const found = demoProfiles.find((p) => p.userId === userId || p.userId === 'demo-user')
    return found ? formatProfile(found) : {
      id: userId,
      userId,
      status: 'unverified',
      verificationStatus: 'unverified',
    }
  }

  const profile = await DriverProfile.findOne({ user: userId })
  return profile ? formatProfile(profile) : { id: userId, userId, status: 'unverified', verificationStatus: 'unverified' }
}

export async function listVerificationQueue(demoMode = false) {
  if (demoMode) {
    return demoProfiles.map(formatProfile)
  }
  const rows = await DriverProfile.find().populate('user', 'name email role driverVerified').sort({ createdAt: -1 })
  return rows.map(formatProfile)
}

export async function updateVerificationDecision(profileId, { decision, rejectionReason, adminId }, demoMode = false) {
  const isApproved = decision === 'verify' || decision === 'verified'
  const nextStatus = isApproved ? 'verified' : 'rejected'

  if (demoMode) {
    const profile = demoProfiles.find((p) => p.id === profileId || p.userId === profileId) || demoProfiles.find((p) => p.userId === 'demo-user')
    if (!profile) throw new Error('Driver profile not found')

    profile.status = nextStatus
    profile.verificationStatus = nextStatus
    profile.verifiedAt = isApproved ? new Date().toISOString() : null
    profile.rejectionReason = isApproved ? null : (rejectionReason || 'Documentation could not be verified')
    profile.reviewedBy = adminId
    return { success: true, profile: formatProfile(profile) }
  }

  const profile = await DriverProfile.findById(profileId)
  if (!profile) throw new Error('Driver profile not found')

  profile.verificationStatus = nextStatus
  profile.rejectionReason = isApproved ? null : (rejectionReason || 'Documentation could not be verified')
  profile.verifiedAt = isApproved ? new Date() : null
  await profile.save()

  if (isApproved) {
    await User.findByIdAndUpdate(profile.user, { $set: { driverVerified: true, role: 'driver' } })
  }

  return { success: true, profile: formatProfile(profile) }
}
