import { Injectable } from "@nestjs/common";
import { User } from "../../DB/model/user.model.js";
import { IUser } from "./../interface/user.interface.js";
import { DatabaseRepository } from "./base.repository.js";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";

@Injectable()
export class UserRepository extends DatabaseRepository<IUser> {
  constructor(@InjectModel(User.name) protected readonly model:Model<IUser>) {
    super(model);
  }
}
