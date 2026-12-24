import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  BadRequestException,
  mixin,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { LanguageEnum } from '../enum/security.enum.js';
import { processMulterUpload } from '../utilis/multer/local.multer.js';

export const MulterInterceptor = ({
  customPath = 'general',
  validation,
  maxFileSize=5,
}: {
  customPath?: string;
  validation: string[];
  maxFileSize?: number;
}) => {
  @Injectable()
  class LocalMulterInterceptor implements NestInterceptor {
    async intercept(
      context: ExecutionContext,
      next: CallHandler,
    ): Promise<Observable<any>> {
      try {
        await processMulterUpload({
          customPath,
          req: context.switchToHttp().getRequest(),
          validation,
        });
      } catch (error: any) {
        throw new BadRequestException(error.message);
      }
      return next.handle().pipe();
    }
  }
 return mixin(LocalMulterInterceptor)
};
