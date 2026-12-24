import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthenticationModule } from './modules/authentication/authentication.module.js';
import { UserModule } from './modules/user/user.module.js';
import { ProductModule } from './modules/product/product.module.js';
import { CategoryModule } from './modules/category/category.module.js';
import { ConfigModule } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import { SharedAuthModule } from './common/module/auth/auth.module.js';
import { CloudService } from './common/service/cloud.service.js';
import { S3Client } from '@aws-sdk/client-s3';

@Module({
  imports: [
    ConfigModule.forRoot({
      envFilePath: ['.env.development', '.env.production'],
      isGlobal:true
    }),

    MongooseModule.forRoot(process.env.DB_URI as string, {
      onConnectionCreate: (connection: Connection) => {
        connection.on('connected', () =>
          console.log('DB connected successfully'),
        );
        connection.on('open', () => console.log('open'));
        connection.on('disconnected', () => console.log('disconnected'));
        connection.on('reconnected', () => console.log('reconnected'));
        connection.on('disconnecting', () => console.log('disconnecting'));

        return connection;
      },
    }),
    SharedAuthModule,
    AuthenticationModule,
    UserModule,
    ProductModule,
    CategoryModule,
  ],
  controllers: [AppController],
  providers: [AppService,CloudService,S3Client],
})
export class AppModule {}
