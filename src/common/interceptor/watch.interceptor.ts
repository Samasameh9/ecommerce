import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  HttpException,
} from '@nestjs/common';
import { Observable, throwError } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';

@Injectable()
export class WatchInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    console.log('Before...');
    const now = Date.now();
    return next.handle().pipe(
      catchError((err) =>
        throwError(() => {
          if (err.message == 'Timeout has occured') {
            err.status = 408;
          }
          throw new HttpException(err.message, err.status);
        }),
      ),
      tap(() => console.log(`After... ${Date.now() - now}ms`)),
    );
  }
}
