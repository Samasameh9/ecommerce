import { applyDecorators, SetMetadata, UseGuards } from "@nestjs/common";
import { RoleEnum } from "../enum/user.enum.js";
import { tokenTypeName } from "./token.decorator.js";
import {  roleName } from "./role.decorator.js";
import { AuthenticationGuard } from "../guard/authentication/authentication.guard.js";
import { AuthorizationGuard } from "../guard/authorization/authorization.guard.js";
import { TokenTypeEnum } from "../enum/security.enum.js";

export const Auth=(role:RoleEnum,tokenType?:TokenTypeEnum)=>{
    return applyDecorators(
        SetMetadata(tokenTypeName,tokenType),
        SetMetadata(roleName,role),
        UseGuards(AuthenticationGuard,AuthorizationGuard)

        
    )
}