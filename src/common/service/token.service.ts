import { ConfigService } from '@nestjs/config';
import { UserRepository } from '../repository/user.repository.js';
import mongoose from 'mongoose';
import { RoleEnum } from '../enum/user.enum.js';
import { TokenTypeEnum } from '../enum/security.enum.js';
import { toObjectId } from '../utilis/objectId.js';
import { randomUUID } from 'node:crypto';
import { CachService } from './cach.service.js';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { HUser } from '../../DB/model/user.model.js';
import { SecurityService } from './security.service.js';
import jwt, { JwtPayload, Secret, SignOptions } from 'jsonwebtoken';
import { JwtService } from '@nestjs/jwt';

type userIdType = mongoose.Types.ObjectId | string;
export type jwtPayloadType = JwtPayload & {
  sub: userIdType;
  audience: number[];
  jti: string;
  exp: string;
  iat: number;
};

@Injectable()
export class TokenService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly cachService: CachService,
    private readonly securityService: SecurityService,
    private readonly configService: ConfigService,
    private readonly jwtService:JwtService
  ) {}

  userBaseKey({ userId }: { userId: userIdType }): string {
    return `User::${userId.toString()}`;
  }
  userEmailBaseKey({ email }: { email: string }): string {
    return `User::${email}`;
  }

  userBaseRevokeTokenKey({ userId }: { userId: userIdType }): string {
    return `${this.userBaseKey({ userId })}::revokeToken`;
  }

  userRevokeTokenKey({
    userId,
    jti,
  }: {
    userId: userIdType;
    jti: string;
  }): string {
    return `${this.userBaseRevokeTokenKey({ userId })}::${jti}`;
  }

  async createToken({
    payload,
    options,
    secret = this.configService.get<string>(
      'ACCESS_USER_TOKEN_SIGNATURE',
    ) as string,
  }: {
    payload: string | object | Buffer;
    secret: Secret;
    options?: SignOptions;
  }): Promise<String> {
    return await this.jwtService.signAsync(payload as JwtPayload, {secret, ...options});
  }

  async verifyToken({
    token,
    secret = this.configService.get<string>(
      'ACCESS_USER_TOKEN_SIGNATURE',
    ) as string,
  }: {
    token: string;
    secret: Secret;
  }): Promise<jwtPayloadType> {
    return await this.jwtService.verifyAsync(token, {secret}) as jwtPayloadType;
  }

  async getTokenSignature({
    role = RoleEnum.USER,
  }: {
    role: RoleEnum;
  }): Promise<{ accessSignature: string; refreshSignature: string }> {
    let signatures: { accessSignature: string; refreshSignature: string };
    switch (role) {
      case RoleEnum.ADMIN:
        signatures = {
          accessSignature: this.configService.get<string>(
            'ACCESS_ADMIN_TOKEN_SIGNATURE',
          ) as string,
          refreshSignature: this.configService.get<string>(
            'REFRESH_ADMIN_TOKEN_SIGNATURE',
          ) as string,
        };
        break;

      default:
        signatures = {
          accessSignature: this.configService.get<string>(
            'ACCESS_USER_TOKEN_SIGNATURE',
          ) as string,
          refreshSignature: this.configService.get<string>(
            'REFRESH_USER_TOKEN_SIGNATURE',
          ) as string,
        };

        break;
    }

    return signatures;
  }

  async getSignature({
    tokenType = TokenTypeEnum.ACCESS,
    role = RoleEnum.USER,
  }: {
    tokenType: TokenTypeEnum;
    role?: RoleEnum;
  }): Promise<String> {
    const signatures = await this.getTokenSignature({ role });
    return tokenType == TokenTypeEnum.ACCESS
      ? signatures.accessSignature
      : signatures.refreshSignature;
  }

  async decodeToken({
    authorization,
    tokenType= TokenTypeEnum.ACCESS,
  }: {
    authorization: string;
    tokenType?: TokenTypeEnum;
  }): Promise<{ user: HUser; payload: jwtPayloadType }> {
    const decoded = jwt.decode(authorization) as jwtPayloadType;

    if (!decoded?.aud?.length) {
      throw new BadRequestException('missing token payload');
    }

    const payload = await this.verifyToken({
      token: authorization,
      secret: (await this.getSignature({
        tokenType,
        role: decoded.aud[0] as unknown as RoleEnum,
      })) as string,
    });
    if (!payload?.sub) {
      throw new BadRequestException('missing token payload');
    }
    if (
      await this.cachService.exists({
        key: this.userRevokeTokenKey({ userId: payload.sub, jti: payload.jti }),
      })
    ) {
      throw new UnauthorizedException('expired login credentials');
    }
    const user = await this.userRepository.findById({
      id: toObjectId(payload.sub),
    });
    if (!user) {
      throw new NotFoundException('invalid user');
    }
    if ((user.changeCredentialsTime?.getTime() ?? 0) > payload.iat * 1000) {
      throw new UnauthorizedException('expired login credentials');
    }
    return { user, payload };
  }

  async createLoginCredentials({
    user,
    options = {},
    issuer,
  }: {
    user: HUser;
    options?: SignOptions;
    issuer: string;
  }): Promise<{ access_token: String; refresh_token: String }> {
    const jwtid = randomUUID();
    const { accessSignature, refreshSignature } = await this.getTokenSignature({
      role: user.role,
    });
    const access_token = await this.createToken({
      payload: { sub: user._id },
      secret: accessSignature,
      options: {
        ...options,
        issuer,
        audience: [user.role as unknown as string],
       expiresIn: Number(this.configService.get('ACCESS_TOKEN_EXPIREIN')),
        jwtid,
      },
    });
    const refresh_token = await this.createToken({
      payload: { sub: user._id },
      secret: refreshSignature,
      options: {
        ...options,
        issuer,
        audience: [user?.role as unknown as string],
      expiresIn: Number(this.configService.get('ACCESS_TOKEN_EXPIREIN')),
        jwtid,
      },
    });

    return { access_token, refresh_token };
  }

  async createRevokeToken({ payload }: { payload: jwtPayloadType }) {
    const consumedTime = Math.ceil(Date.now() / 1000) - payload?.iat;
    const refreshExpiresIn = (payload?.iat +
     Number(this.configService.get('REFRESH_TOKEN_EXPIREIN')));
    const ttl = refreshExpiresIn - consumedTime;

    await this.cachService.set({
      key: this.userRevokeTokenKey({ userId: payload.sub, jti: payload.jti }),
      value: payload.jti,
      ttl,
    });
    return;
  }

  async basicAuth({ email, password }: { email: string; password: string }) {
    const account = await this.userRepository.findOne({ filter: { email } });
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

    return account;
  }
}
