import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  StandardSchemaValidationPipe,
  UsePipes,
} from '@nestjs/common';
import { AuthenticationService } from './authentication.service.js';
import { CreateAuthenticationDto } from './dto/create-authentication.dto.js';
import { UpdateAuthenticationDto } from './dto/update-authentication.dto.js';
import { CValidationPipe } from '../../common/pipe/custom.validation.pipe.js';
import * as validators from './authentication.validation.js';
import type { LoginDto } from './dto/authentication.dto.js';

@Controller('authentication')
export class AuthenticationController {
  constructor(private readonly authenticationService: AuthenticationService) {}

  @Post('login')
  @UsePipes(StandardSchemaValidationPipe)
  login(
    @Body({ schema: validators.loginSchema }) body:LoginDto,
    createAuthenticationDto: CreateAuthenticationDto,
  ) {
    return this.authenticationService.create(createAuthenticationDto);
  }
  @Post()
  create(@Body() createAuthenticationDto: CreateAuthenticationDto) {
    return this.authenticationService.create(createAuthenticationDto);
  }

  @Get()
  findAll() {
    return this.authenticationService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.authenticationService.findOne(+id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateAuthenticationDto: UpdateAuthenticationDto,
  ) {
    return this.authenticationService.update(+id, updateAuthenticationDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.authenticationService.remove(+id);
  }
}
