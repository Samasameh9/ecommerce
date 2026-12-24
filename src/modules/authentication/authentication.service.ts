import { ConfigService } from '@nestjs/config';
import { SecurityService } from './../../common/service/security.service.js';
import { UserRepository } from './../../common/repository/user.repository.js';
import {
  ConfirmEmailDto,
  LoginDto,
  ResendEmailDto,
  SignUpDto,
} from './dto/authentication.dto.js';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { IUser } from '../../common/interface/user.interface.js';
import { ProviderEnum } from '../../common/enum/user.enum.js';
import { CachService } from '../../common/service/cach.service.js';
import { EmailSubjectEnum } from '../../common/enum/email.enum.js';
import { emailEvent } from '../../common/event/email.event.js';
import { EmailService } from '../../common/service/email.service.js';
import { createNumberOtp } from '../../common/utilis/email/otp.js';
import {
  ILoginResponse,
  ISignupWithGmailResponse,
} from './entities/authentication.entity.js';
import { TokenService } from '../../common/service/token.service.js';
import { OAuth2Client, TokenPayload } from 'google-auth-library';

@Injectable()
export class AuthenticationService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly securityService: SecurityService,
    private readonly cachService: CachService,
    private readonly emailService: EmailService,
    private readonly tokenService: TokenService,
    private readonly configService: ConfigService,
    private client: OAuth2Client,
  ) {}

  async verifyGoogleAccount(idToken: string): Promise<TokenPayload> {
    const ticket = await this.client.verifyIdToken({
      idToken,
      audience: (this.configService.get<string>('WEB_CLIENT_IDS') as string)?.split(",") || [],
    });
    const payload = ticket.getPayload();
    if (!payload?.email_verified) {
      throw new BadRequestException('Email not verified');
    }
    return payload;
  }

  async signupWithGmail(
    { idToken }: { idToken: string },
    issuer: string,
  ): Promise<ISignupWithGmailResponse> {
    const { email, name, picture } = await this.verifyGoogleAccount(idToken);

    const existAccount = await this.userRepository.findOne({
      filter: { email: email as string },
    });
    if (existAccount) {
      if (existAccount.provider != ProviderEnum.GOOGLE) {
        throw new ConflictException('invalid account provider');
      }
      return {
        status: 200,
        data: await this.tokenService.createLoginCredentials({
          user: existAccount,
          issuer,
        }),
      };
    }
    const user = await this.userRepository.createOne({
      data: {
        email,
        username: name,
        confirmEmail: new Date(),
        provider: ProviderEnum.GOOGLE,
        image: picture,
      },
    });
    return {
      status: 201,
      data: await this.tokenService.createLoginCredentials({ user, issuer }),
    };
  }

  async confirmEmail({ email, otp }: ConfirmEmailDto) {
    const account = await this.userRepository.findOne({
      filter: {
        email,
        provider: ProviderEnum.SYSTEM,
        confirmEmail: { $exists: false },
      },
    });
    if (!account) {
      throw new NotFoundException('invalid acccount');
    }
    const hashOtp = await this.cachService.get({
      key: this.emailService.userEmailKey({
        email,
        subject: EmailSubjectEnum.CONFIRM_EMAIL,
      }),
    });
    if (!hashOtp || !(await this.securityService.compare(otp, hashOtp))) {
      throw new BadRequestException('invalid otp');
    }
    account.confirmEmail = new Date();
    await account.save();
    await this.cachService.del({
      key: await this.cachService.keys({
        prefix: this.emailService.userEmailKey({
          email,
          subject: EmailSubjectEnum.CONFIRM_EMAIL,
        }),
      }),
    });
    return;
  }
  async sendEmailOtp({
    email,
    subject = EmailSubjectEnum.CONFIRM_EMAIL,
    expiresIn = 120,
    maxTrials = 3,
    blockSeconds = 300,
  }: {
    email: string;
    subject: EmailSubjectEnum;
    expiresIn?: number;
    maxTrials?: number;
    blockSeconds?: number;
  }) {
    const existOtpTtl = await this.cachService.ttl({
      key: this.emailService.userEmailKey({ email, subject }),
    });
    if (existOtpTtl > 0) {
      throw new ConflictException(
        `sorry we canno0t request new otp while existing one is valid try again in ${existOtpTtl}s`,
      );
    }
    let currentTrials =
      (await this.cachService.get({
        key: this.emailService.userEmailOtpTrialsKey({ email, subject }),
      })) ?? 0;
    if (currentTrials >= maxTrials) {
      throw new BadRequestException(`we have reached otp limit`);
    }
    const otp = createNumberOtp();
    await this.cachService.set({
      key: this.emailService.userEmailKey({ email, subject }),
      value: await this.securityService.hash({ plaintext: otp.toString() }),
      ttl: expiresIn,
    });

    const finalTrials = await this.cachService.incrBy({
      key: this.emailService.userEmailOtpTrialsKey({ email, subject }),
    });

    if (finalTrials == 3) {
      await this.cachService.expire({
        key: this.emailService.userEmailOtpTrialsKey({ email, subject }),
        ttl: blockSeconds,
      });
    }

    emailEvent.emit('sendEmail', () => {
      this.emailService.sendEmail({
        to: [email],
        subject,
        html: this.emailService.confirmEmailTemplate({
          subject,
          data: { code: otp },
        }),
      });
    });
  }
  async resendConfirmEmail({ email }: ResendEmailDto) {
    const account = await this.userRepository.findOne({
      filter: {
        email,
        provider: ProviderEnum.SYSTEM,
        confirmEmail: { $exists: false },
      },
    });
    if (!account) {
      throw new NotFoundException('invalid acccount');
    }
    await this.sendEmailOtp({ email, subject: EmailSubjectEnum.CONFIRM_EMAIL });
    return;
  }
  async signup({
    username,
    email,
    password,
    gender,
    phone,
  }: SignUpDto): Promise<IUser> {
    const checkExist = await this.userRepository.findOne({ filter: { email } });
    if (checkExist) {
      throw new ConflictException('Email exists');
    }
    const user = await this.userRepository.create({
      data: {
        username,
        email,
        password,
        gender,
        phone,
      },
    });
    await this.sendEmailOtp({ email, subject: EmailSubjectEnum.CONFIRM_EMAIL });
    return user;
  }

  async login(
    { email, password }: LoginDto,
    issuer: string,
  ): Promise<ILoginResponse> {
    const account = await this.userRepository.findOne({
      filter: {
        email,
        provider: ProviderEnum.SYSTEM,
        confirmEmail: { $exists: true },
      },
    });

    if (!account) {
      throw new NotFoundException('Invalid email or password');
    }

    const match = await this.securityService.compare(
      password,
      account.password as string,
    );

    if (!match) {
      throw new NotFoundException('Invalid email or password');
    }

    account.phone = await this.securityService.decryption(
      account.phone as string,
    );
    return await this.tokenService.createLoginCredentials({
      user: account,
      issuer,
    });
  }
}
