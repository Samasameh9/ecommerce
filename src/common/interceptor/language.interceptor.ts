import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { LanguageEnum } from '../enum/security.enum.js';

@Injectable()
export class LnguageInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    switch (context.getType()) {
      case 'http':
        const req = context.switchToHttp().getRequest() ;
        req.headers['accept-language']= Number(req.headers['accept-language']?? req.user?.lang ?? LanguageEnum.EN)
        break;

      default:
        break;
    }
    return next.handle().pipe();
  }
}
