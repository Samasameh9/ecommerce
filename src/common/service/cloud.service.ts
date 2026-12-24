import { randomUUID } from 'node:crypto';
import {
  S3Client,
  PutObjectCommand,
  ObjectCannedACL,
  CompleteMultipartUploadCommandOutput,
  GetObjectCommand,
  GetObjectCommandOutput,
  DeleteObjectCommand,
  DeleteObjectCommandOutput,
  DeleteObjectsCommand,
  DeleteObjectsCommandOutput,
  ListObjectsV2Command,
  ListObjectsV2CommandOutput,
} from '@aws-sdk/client-s3';
import { Progress, Upload } from '@aws-sdk/lib-storage';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { ConfigService } from '@nestjs/config';
import { BadRequestException, Injectable } from '@nestjs/common';
import { IFile } from '../type/multer.type.js';

@Injectable()
export class CloudService {
  private cloudClient: S3Client;
  private readonly AWS_BUCKET_NAME: string;
  private readonly AWS_ACCESS_KEY_ID: string;
  private readonly AWS_ACCESS_SECRET_KEY: string;
  private readonly AWS_REGION: string;
  private readonly APPLICATION_NAME: string;
  private readonly AWS_S3_EXPIRE_IN: number;
  constructor(private readonly configService: ConfigService) {
    this.AWS_BUCKET_NAME = this.configService.get<string>(
      'AWS_BUCKET_NAME',
    ) as string;
    this.AWS_ACCESS_KEY_ID = this.configService.get<string>(
      'AWS_ACCESS_KEY_ID',
    ) as string;
    this.AWS_ACCESS_SECRET_KEY = this.configService.get<string>(
      'AWS_ACCESS_SECRET_KEY',
    ) as string;
    this.AWS_REGION = this.configService.get<string>('AWS_REGION') as string;
    this.APPLICATION_NAME = this.configService.get<string>(
      'APPLICATION_NAME',
    ) as string;
    this.AWS_S3_EXPIRE_IN = Number(
      this.configService.get<string>('AWS_S3_EXPIRE_IN') as string,
    );
    this.cloudClient = new S3Client({
      region: this.AWS_REGION,
      credentials: {
        accessKeyId: this.AWS_ACCESS_KEY_ID,
        secretAccessKey: this.AWS_ACCESS_SECRET_KEY,
      },
    });
  }
  async createPreSignedUploadAssetLink({
    Bucket = this.AWS_BUCKET_NAME,
    ContentType,
    Originalname,
    folder = 'general',
    expiresIn = this.AWS_S3_EXPIRE_IN,
  }: {
    Bucket?: string;
    ContentType: string;
    Originalname: string;
    folder?: String;
    expiresIn?: number;
  }): Promise<{ url: string; Key: string }> {
    const key = `${this.APPLICATION_NAME}/${folder}/${randomUUID()}_${Originalname}`;
    const command = new PutObjectCommand({
      Bucket,
      Key: key,
      ContentType,
    });
    console.log(key);
    if (!command.input.Key) {
      throw new BadRequestException('fails to upload this assets');
    }
    const url = await getSignedUrl(this.cloudClient, command, { expiresIn });
    return { url, Key: command.input.Key };
  }
  async uploadAsset({
    Bucket = this.AWS_BUCKET_NAME,
    ACL = ObjectCannedACL.private,
    file,
    folder = 'general',
  }: {
    file: Express.Multer.File;
    folder?: string;
    Bucket?: string;
    ACL?: ObjectCannedACL;
  }): Promise<string> {
    const key = `${this.APPLICATION_NAME}/${folder}/${randomUUID()}_${file?.originalname}`;
    const command = new PutObjectCommand({
      Bucket,
      Key: key,
      ACL,
      Body: file?.buffer,
    });
    await this.cloudClient.send(command);
    if (!command.input.Key) {
      throw new BadRequestException('fails to upload this assets');
    }
    return command.input.Key;
  }
  async uploadAssets({
    Bucket = this.AWS_BUCKET_NAME,
    ACL = ObjectCannedACL.private,
    files,
    folder = 'general',
  }: {
    files: IFile[];
    folder?: string;
    Bucket?: string;
    ACL?: ObjectCannedACL;
  }): Promise<string[]> {
    let urls: string[] = [];
    // no blocking
    urls = await Promise.all(
      files.map((file) => this.uploadAsset({ file, ACL, Bucket, folder })),
    );
    return urls;
  }
  async uploadLargeAsset({
    Bucket = this.AWS_BUCKET_NAME,
    ACL = ObjectCannedACL.private,
    file,
    folder = 'general',
    partSize = 5,
  }: {
    file: Express.Multer.File;
    folder?: string;
    Bucket?: string;
    ACL?: ObjectCannedACL;
    partSize?: number;
  }): Promise<CompleteMultipartUploadCommandOutput> {
    const upload = new Upload({
      client: this.cloudClient,
      params: {
        Bucket,
        Key: `${this.APPLICATION_NAME}/${folder}/${randomUUID()}_${file.originalname}`,
        ACL,
        Body: file.buffer,
        ContentType: file.mimetype,
      },
      partSize: partSize * 1024 * 1024,
    });
    upload.on('httpUploadProgress', (process: Progress) => {
      console.log(
        `file upload is ${((process.loaded as number) / (process.total as number)) * 100}%`,
      );
    });
    return await upload.done();
  }
  async uploadLargeAssets({
    Bucket = this.AWS_BUCKET_NAME,
    ACL = ObjectCannedACL.private,
    files,
    folder = 'general',
    partSize = 5,
  }: {
    files: IFile[];
    folder?: string;
    Bucket?: string;
    ACL?: ObjectCannedACL;
    partSize?: number;
  }): Promise<string[]> {
    const result = await Promise.all(
      files.map((file) =>
        this.uploadLargeAsset({ file, ACL, Bucket, folder, partSize }),
      ),
    );
    return result.map((ele) => ele.Key) as string[];
  }
  async createPreSignedFetchAssetLink({
    Bucket = this.AWS_BUCKET_NAME,
    Key,
    expiresIn = this.AWS_S3_EXPIRE_IN,
    download = 'false',
    filename,
  }: {
    Bucket?: string;
    Key: string;
    expiresIn?: number;
    download?: 'true' | 'false';
    filename?: string | undefined;
  }): Promise<string> {
    const command = new GetObjectCommand({
      Bucket,
      Key,
      ResponseContentDisposition:
        download == 'true'
          ? `attachment;filename"${download || filename}"`
          : undefined,
    });
    return await getSignedUrl(this.cloudClient, command, { expiresIn });
  }
  async getAsset({
    Bucket = this.AWS_BUCKET_NAME,
    Key,
  }: {
    Bucket?: string;
    Key: string;
  }): Promise<GetObjectCommandOutput> {
    const command = new GetObjectCommand({
      Bucket,
      Key,
    });

    return await this.cloudClient.send(command);
  }
  async deleteAsset({
    Bucket = this.AWS_BUCKET_NAME,
    Key,
  }: {
    Bucket?: string;
    Key: string;
  }): Promise<DeleteObjectCommandOutput> {
    const command = new DeleteObjectCommand({
      Bucket,
      Key,
    });

    return await this.cloudClient.send(command);
  }
  async deleteAssets({
    Bucket = this.AWS_BUCKET_NAME,
    Keys,
  }: {
    Bucket?: string;
    Keys: string[];
  }): Promise<DeleteObjectsCommandOutput> {
    const command = new DeleteObjectsCommand({
      Bucket,
      Delete: {
        Objects: Keys.map((key) => {
          return { Key: key };
        }),
      },
    });

    return await this.cloudClient.send(command);
  }
  async listFolderDirs({
    Bucket = this.AWS_BUCKET_NAME,
    Prefix,
  }: {
    Bucket?: string;
    Prefix: string;
  }): Promise<ListObjectsV2CommandOutput> {
    const command = new ListObjectsV2Command({
      Bucket,
      Prefix,
    });

    return await this.cloudClient.send(command);
  }
  async deleteFolderByPrefix({
    Bucket = this.AWS_BUCKET_NAME,
    Prefix,
  }: {
    Bucket?: string;
    Prefix: string;
  }): Promise<DeleteObjectCommandOutput> {
    const { Contents } = await this.listFolderDirs({
      Bucket,
      Prefix: `${this.APPLICATION_NAME}/${Prefix}`,
    });
    const Keys = Contents?.map((ele) => ele.Key as string) || [];
    return await this.deleteAssets({ Keys, Bucket });
  }
}
