// import {
//   BadRequestException,
//   Injectable,
//   NestMiddleware,
//   UnauthorizedException,
// } from '@nestjs/common';
// import type { Request, Response, NextFunction } from 'express';
// import { TokenService } from '../service/token.service.js';
// import { IAuth } from '../interface/authentication.interface.js';
// import { TokenTypeEnum } from '../enum/security.enum.js';

// @Injectable()
// export class AuthenticationMiddleware implements NestMiddleware {
//   constructor(private readonly tokenService: TokenService) {}
//   //   async bearerAuth({
//   //     req,
//   //     tokenType = TokenTypeEnum.ACCESS,
//   //   }: {
//   //     req: IAuth;
//   //     tokenType: TokenTypeEnum;
//   //   }) {
//   //     const [key, credentials] = (req.headers['authorization']?.split(' ') ||
//   //       []) as [string, string];
//   //     if (key != 'Bearer' || !credentials) {
//   //       throw new UnauthorizedException();
//   //     }
//   //     const { user, payload } = await this.tokenService.decodeToken({
//   //       authorization: credentials,
//   //       tokenType,
//   //     });
//   //     req.user = user;
//   //     req.payload = payload;
//   //   }
//   async use(
//     req: IAuth & { tokenType: TokenTypeEnum },
//     res: Response,
//     next: NextFunction,
//   ) {
//     try {
//       const { authorization } = req.headers;

//       if (!authorization) {
//         throw new UnauthorizedException('unauthorization account');
//       }
//       const [key, credentials] = (authorization?.split(' ') || []) as [
//         string,
//         string,
//       ];
//       if (!key || !credentials) {
//         throw new UnauthorizedException('unauthorization account');
//       }

//       switch (key) {
//         case 'Basic':
//           const [email, password] = Buffer.from(credentials, 'base64')
//             .toString()
//             .split(':');
//           if (!email || !password) {
//             throw new UnauthorizedException('Invalid basic credentials');
//           }
//           req.user = await this.tokenService.basicAuth({ email, password });

//           break;
//         case 'Bearer':
//           const { user, payload } = await this.tokenService.decodeToken({
//             authorization: credentials,
//             tokenType: req.tokenType,
//           });
//           req.user = user;
//           req.payload = payload;
//           break;

//         default:
//           next(new BadRequestException('invalid authentication approach'));
//           break;
//       }
//       next();
//     } catch (error: any) {
//       next(new BadRequestException(error?.message));
//     }
//   }
// }
// export const preAuthMiddleware = (
//   tokenType: TokenTypeEnum = TokenTypeEnum.ACCESS,
// ) => {
//   return (
//     req: Request & { tokenType: TokenTypeEnum },
//     res: Response,
//     next: NextFunction,
//   ) => {
//     req.tokenType = tokenType;

//     next();
//   };
// };
