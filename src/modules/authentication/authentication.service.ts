import { SecurityService } from './../../common/service/security.service.js';
import { UserRepository } from './../../common/repository/user.repository.js';
import { LoginDto, SignUpDto } from './dto/authentication.dto.js';
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { IUser } from '../../common/interface/user.interface.js';
import { ProviderEnum } from '../../common/enum/user.enum.js';

@Injectable()
export class AuthenticationService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly securityService: SecurityService,
  ) {}
  async signup({
    password,
    email,
    username,
    gender,
    phone,
  }: SignUpDto): Promise<IUser> {
    const exist = await this.userRepository.findOne({ filter: { email } });
    if (exist) {
      throw new ConflictException('Email exists');
    }
    const user = await this.userRepository.createOne({
      data: {
        password,
        email,
        username,
        gender,
        phone,
      },
    });
    return user.toJSON();
  }

  async login({ email, password }: LoginDto): Promise<IUser> {
    const account = await this.userRepository.findOne({
      filter: {
        email,
        provider: ProviderEnum.SYSTEM,
        // confirmEmail: { $exists: true },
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

    // if (account.twoStepVerification) {
    //   await this.sendEmailOtp({
    //     email,
    //     subject: EmailSubjectEnum.TWO_STEP_VERIFICATION,
    //   });
    //   return { twoStepRequired: true };
    // }
    account.phone = await this.securityService.decryption(
      account.phone as string,
    );

    // return await this.tokenService.createLoginCredentials({
    //   user: account,
    //   issuer,
    // });
    return account.toJSON();
  }
}
