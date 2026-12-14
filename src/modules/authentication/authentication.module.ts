import { Module } from '@nestjs/common';
import { AuthenticationService } from './authentication.service.js';
import { AuthenticationController } from './authentication.controller.js';
import { UserModel } from '../../DB/model/user.model.js';
import { UserRepository } from '../../common/repository/user.repository.js';
import { SecurityService } from '../../common/service/security.service.js';
import { ConfigModule } from '@nestjs/config';
import { SecurityModule } from '../../common/module/security.module.js';


@Module({
  imports:[UserModel,SecurityModule,ConfigModule],
  controllers: [AuthenticationController],
  providers: [AuthenticationService,UserRepository],
  exports:[AuthenticationService]

})
export class AuthenticationModule {}
