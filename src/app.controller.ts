import { Controller, Get, Req, Res } from '@nestjs/common';
import { AppService } from './app.service.js';
import { CloudService } from './common/service/cloud.service.js';
import { type Response, type Request } from 'express';
import { pipeline } from 'node:stream';
import { promisify } from 'node:util';
const s3ResponsePipe = promisify(pipeline);
@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    private readonly cloudService: CloudService,
  ) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }
  @Get('/uploads/presigned/*path')
  async getPreSignedAsset(@Req() req: Request) {
    const Key = (req.params.path as string[]).join('/');
    const {
      download = 'false',
      filename = (req.params.path as string[]).pop(),
    } = req.query as { download?: 'true' | 'false'; filename?: string };
    return await this.cloudService.createPreSignedFetchAssetLink({
      Key,
      download,
      filename,
    });
  }

  @Get('/uploads/*path')
  async getAsset(@Req() req: Request, @Res() res: Response) {
    const Key = (req.params.path as string[]).join('/');
    const {
      download = 'false',
      filename = (req.params.path as string[]).pop(),
    } = req.query as { download?: 'true' | 'false'; filename?: string };
    const { Body } = await this.cloudService.getAsset({ Key });
    res.set('Cross-Origin-Resource-Policy', 'cross-origin');
    if (download == 'true') {
      res.setHeader('content-Disposition', `attachment;filename"${filename}"`);
    }
    await s3ResponsePipe(Body as NodeJS.ReadableStream, res);
  }
}
