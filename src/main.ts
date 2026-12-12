import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

async function bootstrap() {
  let Port=process.env.PORT ?? 3000
  const app = await NestFactory.create(AppModule);
  await app.listen(Port,()=>{
    console.log(`server is running on port ${Port}`)
  });
}
await bootstrap();
