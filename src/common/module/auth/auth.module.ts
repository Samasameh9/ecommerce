import { Global, Module } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UserRepository } from '../../repository/user.repository.js';
import { CachService } from '../../service/cach.service.js';
import { TokenService } from '../../service/token.service.js';
import { UserModel } from '../../../DB/model/user.model.js';
import {  ConfigModule, ConfigService } from '@nestjs/config';
import { createClient } from 'redis';
import { SecurityService } from '../../service/security.service.js';

@Global()
@Module({
  imports: [UserModel,ConfigModule],
  providers: [
    {
      provide: 'REDIS_CLIENT',
      inject: [ConfigService],
      useFactory: async (configService: ConfigService) => {
        const client = createClient({
          url: configService.get<string>('REDIS_URI'),
        });
        client.on('error', (err) => console.log(`Redis client Error`, err));
        await client.connect();
        console.log(`Redis connected succesfully`);
        return client;
      },
    },
    UserRepository,
    CachService,
    TokenService,
    JwtService,
    SecurityService
  ],
  exports: [
    'REDIS_CLIENT',
    UserRepository,
    CachService,
    SecurityService,
    TokenService,
    JwtService,
  ],
})
export class SharedAuthModule {}
