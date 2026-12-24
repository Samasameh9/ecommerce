import { IUser } from './../../common/interface/user.interface.js';
import { HydratedDocument } from 'mongoose';

import {
  AccountStatusEnum,
  GenderEnum,
  PrivacyEnum,
  ProviderEnum,
  RoleEnum,
} from '../../common/enum/user.enum.js';
import {
  MongooseModule,
  Prop,
  Schema,
  SchemaFactory,
  Virtual,
} from '@nestjs/mongoose';
import { SecurityModule } from '../../common/module/security.module.js';
import { SecurityService } from '../../common/service/security.service.js';
import { LanguageEnum } from '../../common/enum/security.enum.js';

@Schema({
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
  strict: true,
  strictQuery: true,
})
export class User implements IUser {
  @Prop({
    type: Number,
    enum: AccountStatusEnum,
    default: AccountStatusEnum.ACTIVE,
  })
  status: AccountStatusEnum;
  changeStatusAt: Date;
  @Prop({ type: String, minLength: 3, maxLength: 15, required: true })
  firstName: string;

  @Prop({ type: String, minLength: 3, maxLength: 15, required: true })
  lastName: string;

  @Prop({ type: String, unique: true, required: true })
  email: string;
  @Prop({
    type: String,
    required: function (this: IUser): boolean {
      return this.provider == ProviderEnum.SYSTEM;
    },
  })
  password: string;
  @Prop({ type: Date })
  DOB?: Date | undefined;
  @Prop({ type: String })
  image?: string | undefined;
  @Prop({ type: Date })
  confirmEmail?: Date | undefined;
  @Prop({ type: String })
  phone?: string | undefined;
  @Prop({ type: Date })
  changeCredentialsTime?: Date | undefined;
  @Prop({ type: Boolean, default: false })
  twoStepVerification: boolean;
  @Prop({
    type: Number,
    enum: GenderEnum,
    default: GenderEnum.Male,
  })
  gender: GenderEnum;
  @Prop({
    type: Number,
    enum: RoleEnum,
    default: RoleEnum.USER,
  })
  role: RoleEnum;
  @Prop({
    type: Number,
    default: ProviderEnum.SYSTEM,
    enum: ProviderEnum,
  })
  provider: ProviderEnum;
  @Prop({
    type: Number,
    default: PrivacyEnum.PUBLIC,
    enum: PrivacyEnum,
  })
  privacy: PrivacyEnum;
   @Prop({
    type: Number,
    enum: LanguageEnum,
  })
  lang: LanguageEnum| undefined;

  @Virtual({
    set: function (this: IUser, value: string) {
      const [firstName, lastName] = value?.split(' ') || [];
      this.firstName = firstName;
      this.lastName = lastName;
    },
    get: function (this: IUser) {
      return `${this.firstName} ${this.lastName}`;
    },
  })
  username?: string | undefined;
}

const userSchema = SchemaFactory.createForClass(User);
export type HUser = HydratedDocument<IUser>;
// export const UserModel = MongooseModule.forFeature([
//   { name: User.name, schema: userSchema },
// ]);

export const UserModel = MongooseModule.forFeatureAsync([
  {
    name: User.name,
    imports: [SecurityModule],
    inject: [SecurityService],
    useFactory: (securityService: SecurityService) => {
      const schema = userSchema;
      userSchema.pre('validate', function () {
        if (this.provider == ProviderEnum.GOOGLE && this.password) {
          throw new Error('Google account cannot hold password');
        }
      });
      // hook pre save
      userSchema.pre('save', async function () {
        if (this.isModified('password')) {
          this.password = await securityService.hash({
            plaintext: this.password as string,
          });
        }
        if (this.isModified('phone')) {
          this.phone = await securityService.encryption(this.phone as string);
        }
      });
      // hook soft delete
      userSchema.pre(['findOne', 'find', 'countDocuments'], function () {
        const query = this.getFilter();
        if (query.paranoid != false) {
          this.setQuery({
            ...query,
            status: { $ne: AccountStatusEnum.ARCHIVE },
          });
        }
      });
      // hook update with soft delete
      userSchema.pre(
        ['updateOne', 'findOneAndUpdate', 'updateMany'],
        function () {
          const query = this.getFilter();
          const update = this.getUpdate() as HUser;

          if (update.status == AccountStatusEnum.ACTIVE) {
            this.setQuery({
              ...query,
              status: { $eq: AccountStatusEnum.ARCHIVE },
            });
          } else if (update.status == AccountStatusEnum.ARCHIVE) {
            this.setQuery({
              ...query,
              status: { $ne: AccountStatusEnum.ARCHIVE },
            });
          }
          if (!update.status && query.paranoid != false) {
            this.setQuery({
              ...query,
              status: { $ne: AccountStatusEnum.ARCHIVE },
            });
          }

          this.setUpdate({
            ...this.getUpdate(),
            ...(update.status ? { changeStatusAt: new Date() } : {}),
          });
        },
      );

      userSchema.pre(
        ['deleteMany', 'deleteOne', 'findOneAndDelete'],
        function () {
          const query = this.getFilter();

          if (!query.force) {
            this.setQuery({
              ...query,
              status: { $eq: AccountStatusEnum.ARCHIVE },
            });
          }
        },
      );
      return schema;
    },
  },
]);
