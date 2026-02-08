import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';

/**
 * Service for encrypting and decrypting sensitive credentials
 * Uses AES-256-GCM for authenticated encryption
 */
@Injectable()
export class CredentialService {
    private readonly algorithm = 'aes-256-gcm';
    private readonly key: Buffer;
    private readonly ivLength = 16; // 128 bits
    private readonly authTagLength = 16; // 128 bits

    constructor(private configService: ConfigService) {
        const encryptionKey = this.configService.get<string>('ENCRYPTION_KEY');

        if (!encryptionKey) {
            throw new Error(
                'ENCRYPTION_KEY is not configured. Generate one with: ' +
                'node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))"'
            );
        }

        // Ensure key is exactly 32 bytes (256 bits)
        if (encryptionKey.length !== 64) {
            throw new Error('ENCRYPTION_KEY must be 64 hex characters (32 bytes)');
        }

        this.key = Buffer.from(encryptionKey, 'hex');
    }

    /**
     * Encrypt a plaintext string
     * @param plaintext The string to encrypt
     * @returns Base64-encoded string containing IV + encrypted data + auth tag
     */
    encrypt(plaintext: string): string {
        try {
            // Generate random IV
            const iv = crypto.randomBytes(this.ivLength);

            // Create cipher
            const cipher = crypto.createCipheriv(this.algorithm, this.key, iv);

            // Encrypt the data
            let encrypted = cipher.update(plaintext, 'utf8', 'hex');
            encrypted += cipher.final('hex');

            // Get authentication tag
            const authTag = cipher.getAuthTag();

            // Combine IV + encrypted data + auth tag
            const combined = Buffer.concat([
                iv,
                Buffer.from(encrypted, 'hex'),
                authTag,
            ]);

            // Return as base64
            return combined.toString('base64');
        } catch (error) {
            throw new Error(`Encryption failed: ${error.message}`);
        }
    }

    /**
     * Decrypt an encrypted string
     * @param ciphertext Base64-encoded string containing IV + encrypted data + auth tag
     * @returns Decrypted plaintext string
     */
    decrypt(ciphertext: string): string {
        try {
            // Decode from base64
            const combined = Buffer.from(ciphertext, 'base64');

            // Extract components
            const iv = combined.subarray(0, this.ivLength);
            const authTag = combined.subarray(combined.length - this.authTagLength);
            const encrypted = combined.subarray(this.ivLength, combined.length - this.authTagLength);

            // Create decipher
            const decipher = crypto.createDecipheriv(this.algorithm, this.key, iv);
            decipher.setAuthTag(authTag);

            // Decrypt the data
            let decrypted = decipher.update(encrypted.toString('hex'), 'hex', 'utf8');
            decrypted += decipher.final('utf8');

            return decrypted;
        } catch (error) {
            throw new Error(`Decryption failed: ${error.message}`);
        }
    }

    /**
     * Validate that a ciphertext can be decrypted
     * Useful for testing credential validity without exposing the plaintext
     */
    canDecrypt(ciphertext: string): boolean {
        try {
            this.decrypt(ciphertext);
            return true;
        } catch {
            return false;
        }
    }

    /**
     * Re-encrypt data (useful for key rotation)
     */
    reEncrypt(oldCiphertext: string): string {
        const plaintext = this.decrypt(oldCiphertext);
        return this.encrypt(plaintext);
    }
}
