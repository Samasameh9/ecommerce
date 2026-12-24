
import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { LanguageEnum } from '../enum/security.enum.js';

export const Language = createParamDecorator(
  (data: string, ctx: ExecutionContext) => {
    const ctxType=ctx.getType()
    let lang!:LanguageEnum
    switch (ctxType) {
      case 'http':
        lang=ctx.switchToHttp().getRequest().headers['accept-language']
        break;
    
      default:
        break;
    }
    
    return lang
  },
);
