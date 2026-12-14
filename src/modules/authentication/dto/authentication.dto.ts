import {
  IsEmail,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPhoneNumber,
  IsStrongPassword,
  Length,
  Max,
  Min,
  ValidateIf,
} from 'class-validator';
import { IsMatch } from '../../../common/decorator/match.decorator.js';

export class LoginDto {
  @IsEmail()
  email: string;

  @IsStrongPassword()
  password: string;
}
export class SignUpDto extends LoginDto {
  @Length(5, 52, { message: 'username must be more than 5 and less than 25 ' })
  @IsNotEmpty()
  username: string;

  @Max(100)
  @Min(10)
  @IsNumber()
  @IsOptional()
  age?: number;

  @IsNumber()
  @IsOptional()
  gender?: number;

  @IsPhoneNumber()
  phone?: string;

  @ValidateIf((value) => {
    return value.password;
  })
  @IsMatch('password')
  confirmPassword: string;
}
