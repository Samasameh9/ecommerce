import { SetMetadata } from "@nestjs/common"
import { RoleEnum } from "../enum/user.enum.js"
export const roleName='Role'
export const Role=(role:RoleEnum=RoleEnum.USER)=>{
    return SetMetadata(roleName,role)
}