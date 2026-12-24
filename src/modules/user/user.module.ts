import {  Module } from '@nestjs/common';
import { UserService } from './user.service.js';
import { UserController } from './user.controller.js';
import { CloudService } from '../../common/service/cloud.service.js';
import { S3Client } from '@aws-sdk/client-s3';
@Module({
  imports:[],
  controllers: [UserController],
  providers: [UserService,CloudService,S3Client],
})
export class UserModule {
  //  configure(consumer: MiddlewareConsumer) {
  //   consumer
  //     .apply()
  //     .forRoutes(UserController);
  // }
}
