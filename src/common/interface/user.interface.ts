import mongoose from "mongoose";
import { AccountStatusEnum, GenderEnum, PrivacyEnum, ProviderEnum, RoleEnum } from "../enum/user.enum.js";
import { LanguageEnum } from "../enum/security.enum.js";


export interface IUser {
  status:AccountStatusEnum;
  changeStatusAt?:Date;
  firstName: string;
  lastName: string;
  username?:string
  email: string;
  password: string;
  DOB?: Date;
  image?: string;
  confirmEmail?: Date;
  phone?: string;
  changeCredentialsTime?: Date;
  twoStepVerification?: boolean;
  gender: GenderEnum;
  role: RoleEnum;
  provider: ProviderEnum;
  createdAt?:Date;
  updatedAt?:Date;
  privacy:PrivacyEnum;
  lang?:LanguageEnum
  
}
