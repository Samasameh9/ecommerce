import {
  Controller,
  Get,
  Patch,
  Req,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { UserService } from './user.service.js';
import { type IAuth } from '../../common/interface/authentication.interface.js';
import { User } from '../../common/decorator/user.decorator.js';
import { type HUser } from '../../DB/model/user.model.js';
import { Auth } from '../../common/decorator/auth.decorator.js';
import { RoleEnum } from '../../common/enum/user.enum.js';
import { Language } from '../../common/decorator/language.decorator.js';
import { LanguageEnum } from '../../common/enum/security.enum.js';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  FileValidation,
  localFileUpload,
} from '../../common/utilis/multer/local.multer.js';
import { MulterInterceptor } from '../../common/interceptor/multer.interceptor.js';

@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @UseInterceptors(
    FileInterceptor('attachment', localFileUpload({})),
    MulterInterceptor({
      customPath: 'users',
      validation: FileValidation.image,
    }),
  )
  @Auth(RoleEnum.USER)
  @Patch('profile-image')
  async profileImage(
    @Req() req: IAuth,
    @User() user: HUser,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.userService.profileImage(file,user);
  }

  @Auth(RoleEnum.USER)
  @Get('profile')
  async profile(
    @Req() req: IAuth,
    @User() user: HUser,
    @Language() lang: LanguageEnum,
  ) {
    const data = await this.userService.profile(user);
    return { data, lang };
  }
}
