import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { LnguageInterceptor } from './common/interceptor/language.interceptor.js';
import { TransformInterceptor } from './common/interceptor/response.interceptor.js';
import express from 'express'
async function bootstrap() {
  let Port = process.env.PORT ?? 3000;
  const app = await NestFactory.create(AppModule);
  app.enableCors();
  app.use("/assets",express.static('./assets'))
  app.useGlobalInterceptors(
    new LnguageInterceptor(),
    new TransformInterceptor(),
  );
  await app.listen(Port, () => {
    console.log(`server is running on port ${Port}`);
  });
}
await bootstrap();
