import { Module } from '@nestjs/common';
import { AuthenticationService } from './authentication.service.js';
import { AuthenticationController } from './authentication.controller.js';
import { EmailService } from '../../common/service/email.service.js';
import { OAuth2Client } from 'google-auth-library';

@Module({
  imports: [],
  controllers: [AuthenticationController],
  providers: [
    AuthenticationService,
    EmailService,
    OAuth2Client,
  ],
  exports: [],
})
export class AuthenticationModule {}
