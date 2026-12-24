import { Injectable } from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { HUser } from '../../DB/model/user.model.js';
import { IFile } from '../../common/type/multer.type.js';
import { CloudService } from '../../common/service/cloud.service.js';
import { IUser } from '../../common/interface/user.interface.js';

@Injectable()
export class UserService {
  constructor(private readonly cloudService:CloudService){}

 async profile(user:HUser) {
    return user;
  }

 async profileImage(file: IFile, user: HUser): Promise<IUser> {
    const oldImg = user.image;
    const { Key } = await this.cloudService.uploadLargeAsset({
      file,
      folder: `${user._id.toString()}`,
    });
    user.image = Key as string;
    await user.save();
    if (oldImg?.length) {
      await this.cloudService.deleteAsset({ Key: oldImg as string });
    }
    return user.toJSON();
}
}