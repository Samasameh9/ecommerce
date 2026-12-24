import {
  CanActivate,
  ExecutionContext,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { HUser } from '../../../DB/model/user.model.js';
import { CtxType } from '../../interface/authentication.interface.js';
import { RoleEnum } from '../../enum/user.enum.js';
import { roleName } from '../../decorator/role.decorator.js';

@Injectable()
export class AuthorizationGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}
  async canActivate(context: ExecutionContext): Promise<boolean> {
    try {
        const currentRole=this.reflector.getAllAndOverride<RoleEnum>(roleName,[context.getHandler(),context.getClass()])
      const ctxTypeValue: CtxType = context.getType();
      let user!: HUser;
    
      switch (ctxTypeValue) {
        case 'http':
          user = context.switchToHttp().getRequest().user;
          break;
    
        default:
          break;
      }

     
      return user?.role >= currentRole ;
    } catch (error: any) {
      return false;
    }
  }
}
