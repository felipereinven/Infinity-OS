import { Router } from 'express';
import { TFAService } from '../services/tfaService';
import { storage } from '../storage';
import { z } from 'zod';

const router = Router();

// Esquemas de validación
const setupTfaSchema = z.object({
  secret: z.string(),
  token: z.string(),
});

const verifyTfaSchema = z.object({
  token: z.string(),
  rememberDevice: z.boolean().optional(),
});

const disableTfaSchema = z.object({
  currentPassword: z.string(),
  token: z.string(),
});

// GET /api/tfa/setup - Generar secreto para configurar TFA
router.get('/setup', async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: 'Not authenticated' });
    }

    // Verificar si el usuario ya tiene TFA habilitado
    if (req.user.tfaEnabled) {
      return res.status(400).json({ message: 'TFA is already enabled' });
    }

    const secret = TFAService.generateTFASecret(req.user.email);
    const qrCodeUrl = await TFAService.generateQRCode(secret.otpauth_url!);
    const backupCodes = TFAService.generateBackupCodes();

    res.json({
      secret: secret.base32,
      qrCode: qrCodeUrl,
      backupCodes,
    });
  } catch (error) {
    console.error('TFA setup error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// POST /api/tfa/enable - Habilitar TFA después de verificar el token
router.post('/enable', async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: 'Not authenticated' });
    }

    const { secret, token } = setupTfaSchema.parse(req.body);

    // Verificar el token con el secreto
    const isValid = TFAService.verifyToken(secret, token);
    if (!isValid) {
      return res.status(400).json({ message: 'Invalid verification code' });
    }

    // Generar códigos de respaldo
    const backupCodes = TFAService.generateBackupCodes();

    // Actualizar usuario con TFA habilitado
    await storage.updateUser(req.user.id, {
      tfaEnabled: true,
      tfaSecret: secret,
      tfaBackupCodes: backupCodes,
    });

    res.json({ 
      message: 'TFA enabled successfully',
      backupCodes 
    });
  } catch (error) {
    console.error('TFA enable error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// POST /api/tfa/verify - Verificar código TFA durante el login
router.post('/verify', async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: 'Not authenticated' });
    }

    const { token, rememberDevice } = verifyTfaSchema.parse(req.body);

    // Verificar el token con el secreto del usuario
    let isValid = false;
    if (req.user.tfaSecret) {
      isValid = TFAService.verifyToken(req.user.tfaSecret, token);
    }

    // Si el token normal no funciona, verificar códigos de respaldo
    if (!isValid && req.user.tfaBackupCodes) {
      const codeIndex = req.user.tfaBackupCodes.indexOf(token);
      if (codeIndex !== -1) {
        isValid = true;
        // Remover el código de respaldo usado
        const updatedBackupCodes = [...req.user.tfaBackupCodes];
        updatedBackupCodes.splice(codeIndex, 1);
        await storage.updateUser(req.user.id, {
          tfaBackupCodes: updatedBackupCodes,
        });
      }
    }

    if (!isValid) {
      return res.status(400).json({ message: 'Invalid verification code' });
    }

    // Si el usuario eligió recordar el dispositivo
    if (rememberDevice) {
      const userAgent = req.headers['user-agent'] || '';
      const ipAddress = req.ip || req.connection.remoteAddress || '';
      const deviceFingerprint = TFAService.generateDeviceFingerprint(userAgent, ipAddress);
      const deviceName = `${req.headers['user-agent']?.split(' ')[0] || 'Unknown'} - ${ipAddress}`;

      await TFAService.addTrustedDevice(
        req.user.id,
        deviceFingerprint,
        deviceName,
        ipAddress,
        userAgent
      );

      // Guardar el device fingerprint en la sesión
      (req.session as any).deviceFingerprint = deviceFingerprint;
    }

    res.json({ message: 'TFA verification successful' });
  } catch (error) {
    console.error('TFA verify error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// POST /api/tfa/disable - Deshabilitar TFA
router.post('/disable', async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: 'Not authenticated' });
    }

    const { currentPassword, token } = disableTfaSchema.parse(req.body);

    // Verificar la contraseña actual
    const bcrypt = await import('bcryptjs');
    const isPasswordValid = await bcrypt.compare(currentPassword, req.user.password);
    if (!isPasswordValid) {
      return res.status(400).json({ message: 'Invalid current password' });
    }

    // Verificar el token TFA
    if (req.user.tfaSecret) {
      const isTokenValid = TFAService.verifyToken(req.user.tfaSecret, token);
      if (!isTokenValid) {
        return res.status(400).json({ message: 'Invalid verification code' });
      }
    }

    // Deshabilitar TFA
    await storage.updateUser(req.user.id, {
      tfaEnabled: false,
      tfaSecret: null,
      tfaBackupCodes: null,
    });

    // Limpiar dispositivos de confianza
    await TFAService.cleanExpiredDevices(req.user.id);

    res.json({ message: 'TFA disabled successfully' });
  } catch (error) {
    console.error('TFA disable error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// GET /api/tfa/trusted-devices - Obtener dispositivos de confianza
router.get('/trusted-devices', async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: 'Not authenticated' });
    }

    const devices = await storage.getTrustedDevices(req.user.id);
    res.json(devices);
  } catch (error) {
    console.error('Get trusted devices error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// DELETE /api/tfa/trusted-devices/:id - Remover dispositivo de confianza
router.delete('/trusted-devices/:id', async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: 'Not authenticated' });
    }

    const deviceId = parseInt(req.params.id);
    if (isNaN(deviceId)) {
      return res.status(400).json({ message: 'Invalid device ID' });
    }

    await storage.removeTrustedDevice(deviceId);
    res.json({ message: 'Trusted device removed successfully' });
  } catch (error) {
    console.error('Remove trusted device error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

export default router;