import { Request } from "express";
import { HUser } from "../../DB/model/user.model.js";
import { jwtPayloadType } from "../service/token.service.js";

export type CtxType='http'| 'ws'|'gql'|'rpc'
export interface IAuth extends Request{
  user: HUser;
  payload: jwtPayloadType;
}

