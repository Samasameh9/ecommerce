import {
  Controller,
  Post,
  Body,
  ValidationPipe,
  UsePipes,
  HttpCode,
  HttpStatus,
  Patch,
  Req,
  Res,
} from '@nestjs/common';
import { AuthenticationService } from './authentication.service.js';
import {
  ConfirmEmailDto,
  LoginDto,
  ResendEmailDto,
  SignUpDto,
} from './dto/authentication.dto.js';
import { getIssuer } from '../../common/utilis/issuer.js';
import { type Response, type Request } from 'express';

@UsePipes(
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    stopAtFirstError: true,
  }),
)
@Controller('auth')
export class AuthenticationController {
  constructor(private readonly authenticationService: AuthenticationService) {}

  @Post('signup')
  async signup(@Body(ValidationPipe) body: SignUpDto) {
    return await this.authenticationService.signup(body);
  }

  @Post('signup-with-gmail')
  async signUpWithGmail(
    @Req() req: Request,
    @Body(ValidationPipe) body: any,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { data, status } = await this.authenticationService.signupWithGmail(
      body,
      getIssuer(req),
    );
    res.status(status);
    return { message: 'Done', data };
  }

  @HttpCode(HttpStatus.NO_CONTENT)
  @Patch('confirm-email')
  async confirmEmail(@Body(ValidationPipe) body: ConfirmEmailDto) {
    return await this.authenticationService.confirmEmail(body);
  }

  @Patch('resend-confirm-email')
  async resendConfirmEmail(@Body(ValidationPipe) body: ResendEmailDto) {
    return await this.authenticationService.resendConfirmEmail(body);
  }

  @HttpCode(HttpStatus.OK)
  @Post('login')
  async login(@Req() req: Request, @Body(ValidationPipe) body: LoginDto) {
    return await this.authenticationService.login(body, getIssuer(req));
  }
}
