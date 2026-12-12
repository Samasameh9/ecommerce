import { Module } from '@nestjs/common';
import { AuthenticationService } from './authentication.service.js';
import { AuthenticationController } from './authentication.controller.js';

@Module({
  controllers: [AuthenticationController],
  providers: [AuthenticationService],
  exports:[AuthenticationService]

})
export class AuthenticationModule {}
