
import { PipeTransform, Injectable, ArgumentMetadata, BadRequestException } from '@nestjs/common';
import { ZodType } from 'zod';

@Injectable()
export class CValidationPipe implements PipeTransform {
constructor(private readonly schema:ZodType){}
  transform(value: any, metadata: ArgumentMetadata) {
   
    const validationResult = this.schema.safeParse(value);
    if (!validationResult.success) {
      throw new BadRequestException(
      {  message:"validation Error",
       cause: {issues:validationResult.error.issues}}
      );
    }
    return  validationResult.data;

};

}
