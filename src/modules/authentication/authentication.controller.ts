import {
  Controller,
  Post,
  Body,
  ValidationPipe,
  UsePipes,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { AuthenticationService } from './authentication.service.js';
import { LoginDto, SignUpDto } from './dto/authentication.dto.js';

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
    const data = await this.authenticationService.signup(body);
    return { message: 'Done', data };
  }
@HttpCode(HttpStatus.OK)
  @Post('login')
  async login(@Body(ValidationPipe) body: LoginDto) {
    const data = await this.authenticationService.login(body);
    return { message: 'Done', data };
  }
}
