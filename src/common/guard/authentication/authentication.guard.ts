import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { CtxType, IAuth } from '../../interface/authentication.interface.js';
import { TokenService } from '../../service/token.service.js';
import { Reflector } from '@nestjs/core';
import { TokenTypeEnum } from '../../enum/security.enum.js';
import { tokenTypeName } from '../../decorator/token.decorator.js';

@Injectable()
export class AuthenticationGuard implements CanActivate {
  constructor(private readonly tokenService: TokenService,private readonly reflector:Reflector) {}
  async canActivate(context: ExecutionContext): Promise<boolean> {
    try {
      const tokenType=this.reflector.getAllAndOverride<TokenTypeEnum>(tokenTypeName,[context.getHandler(),context.getClass()])?? TokenTypeEnum.ACCESS
      const ctxTypeValue: CtxType = context.getType();
      let req!: IAuth;
      let authorization!: string;
      switch (ctxTypeValue) {
        case 'http':
          req = context.switchToHttp().getRequest();
          authorization = req.headers.authorization as string;
          break;
        case 'ws':
          authorization = context.switchToWs().getClient().handshake
            .auth?.authorization;

          break;

        default:
          break;
      }

      const [key, credentials] = authorization.split(' ') || [];
      if (!authorization || !credentials) {
        throw new UnauthorizedException();
      }

      switch (key) {
        case 'Basic':
          const [email, password] = Buffer.from(credentials, 'base64')
            .toString()
            .split(':');
          if (!email || !password) {
            throw new UnauthorizedException('Invalid basic credentials');
          }
          req.user = await this.tokenService.basicAuth({ email, password });

          break;
        case 'Bearer':
          const { user, payload } = await this.tokenService.decodeToken({
            authorization: credentials,
            tokenType
          });
          req.user = user;
          req.payload = payload;
          break;
        default:
          throw new UnauthorizedException();
          break;
      }
      return true;
    } catch (error: any) {
      throw new UnauthorizedException(error?.message);
    }
  }
}
