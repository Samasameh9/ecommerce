import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import crypto from 'node:crypto';
import bcrypt from 'bcrypt';

@Injectable()
export class SecurityService {
  private IV_LENGTH!: number;
  private ENC_KEY!: string;
  constructor(private configService: ConfigService) {
    this.ENC_KEY = this.configService.get<string>('ENC_KEY') as string;
    this.IV_LENGTH = Number(
      this.configService.get<string>('IV_LENGTH') as string,
    );
  }

  async encryption(plaintext: string): Promise<string> {
    const iv = crypto.randomBytes(this.IV_LENGTH);
    const cipher = crypto.createCipheriv('aes-256-cbc', this.ENC_KEY, iv);
    let encryptedData = cipher.update(plaintext, 'utf-8', 'hex');
    encryptedData += cipher.final('hex');

    return `${iv.toString('hex')}::${encryptedData}`;
  }

  async decryption(ciphertext: string): Promise<string> {
    const [iv, encryptedData] = ciphertext.split('::') as [string, string];
    const iv_vector: Buffer = Buffer.from(iv as string, 'hex');
    const decryptedVector = crypto.createDecipheriv(
      'aes-256-cbc',
      this.ENC_KEY,
      iv_vector,
    );
    let plaintext = decryptedVector.update(encryptedData, 'hex', 'utf-8');
    plaintext += decryptedVector.final('utf-8');
    return plaintext;
  }

  async hash({
    plaintext,
    round = 12,
    minor = 'b',
    approach = 'bcrypt',
  }: {
    plaintext: string;
    round?: number;
    minor?: 'a' | 'b';
    approach?: string;
  }): Promise<string> {
    let ciphertext = '';

    const salt = (await bcrypt.genSalt(round, minor)).toString();
    ciphertext = await bcrypt.hash(plaintext, salt);

    return ciphertext;
  }

  async compare(
    plaintext: string | number,
    ciphertext: string,
    approach: string = 'bcrypt',
  ): Promise<Boolean> {
    let match = false;

    match = await bcrypt.compare(plaintext as string, ciphertext);

    return match;
  }
}
