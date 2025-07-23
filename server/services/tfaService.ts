import speakeasy from 'speakeasy';
import QRCode from 'qrcode';
import * as crypto from 'crypto';
import { storage } from '../storage';

export class TFAService {
  // Generate TFA secret for new setup
  static generateTFASecret(userEmail: string) {
    return speakeasy.generateSecret({
      name: `Infinity TravelOS (${userEmail})`,
      issuer: 'Infinity TravelOS',
      length: 32,
    });
  }

  // Generate QR code for TFA setup
  static async generateQRCode(secret: string): Promise<string> {
    return await QRCode.toDataURL(secret);
  }

  // Verify TFA token
  static verifyToken(secret: string, token: string, window = 1): boolean {
    return speakeasy.totp.verify({
      secret,
      encoding: 'base32',
      token,
      window,
    });
  }

  // Generate backup codes
  static generateBackupCodes(count = 8): string[] {
    const codes: string[] = [];
    for (let i = 0; i < count; i++) {
      const code = crypto.randomBytes(4).toString('hex').toUpperCase();
      codes.push(`${code.slice(0, 4)}-${code.slice(4, 8)}`);
    }
    return codes;
  }

  // Generate device fingerprint
  static generateDeviceFingerprint(userAgent: string, ipAddress: string): string {
    const data = `${userAgent}|${ipAddress}|${Date.now()}`;
    return crypto.createHash('sha256').update(data).digest('hex');
  }

  // Check if device is trusted
  static async isDeviceTrusted(userId: number, deviceFingerprint: string): Promise<boolean> {
    const trustedDevices = await storage.getTrustedDevices(userId);
    const now = new Date();
    
    return trustedDevices.some(device => 
      device.deviceFingerprint === deviceFingerprint && 
      new Date(device.expiresAt) > now
    );
  }

  // Add trusted device
  static async addTrustedDevice(
    userId: number, 
    deviceFingerprint: string, 
    deviceName: string,
    ipAddress: string,
    userAgent: string,
    expiryDays = 30
  ) {
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + expiryDays);

    return await storage.addTrustedDevice({
      userId,
      deviceFingerprint,
      deviceName,
      ipAddress,
      userAgent,
      expiresAt,
    });
  }

  // Clean expired trusted devices
  static async cleanExpiredDevices(userId: number) {
    const trustedDevices = await storage.getTrustedDevices(userId);
    const now = new Date();
    
    const expiredDeviceIds = trustedDevices
      .filter(device => new Date(device.expiresAt) <= now)
      .map(device => device.id);

    for (const deviceId of expiredDeviceIds) {
      await storage.removeTrustedDevice(deviceId);
    }
  }
}