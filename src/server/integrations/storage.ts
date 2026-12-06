import "server-only";

import { createHash } from "node:crypto";
import { Readable } from "node:stream";

import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
  S3ServiceException,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

import { env } from "@/env";
import { NotFoundError, ProviderError } from "@/server/errors";
import { createLogger } from "@/server/logger";

import { sanitizeFilename } from "./storage-key";

const UPLOAD_URL_TTL_SECONDS = 300;
const DOWNLOAD_URL_TTL_SECONDS = 90;

const logger = createLogger({ module: "storage" });

const s3 = new S3Client({
  region: env.STORAGE_REGION,
  endpoint: env.STORAGE_ENDPOINT,
  credentials: {
    accessKeyId: env.STORAGE_ACCESS_KEY_ID,
    secretAccessKey: env.STORAGE_SECRET_ACCESS_KEY,
  },
  requestChecksumCalculation: "WHEN_REQUIRED",
  responseChecksumValidation: "WHEN_REQUIRED",
});

export type SignedUpload = {
  uploadUrl: string;
  headers: Record<string, string>;
  expiresAt: Date;
};

type CreateUploadUrlParams = {
  key: string;
  contentType: string;
  sizeBytes: number;
};

export async function createUploadUrl({
  key,
  contentType,
  sizeBytes,
}: CreateUploadUrlParams): Promise<SignedUpload> {
  const command = new PutObjectCommand({
    Bucket: env.STORAGE_BUCKET,
    Key: key,
    ContentType: contentType,
    ContentLength: sizeBytes,
  });

  const uploadUrl = await getSignedUrl(s3, command, {
    expiresIn: UPLOAD_URL_TTL_SECONDS,
    signableHeaders: new Set(["content-type", "content-length"]),
  });

  return {
    uploadUrl,
    headers: { "Content-Type": contentType },
    expiresAt: new Date(Date.now() + UPLOAD_URL_TTL_SECONDS * 1000),
  };
}

type CreateDownloadUrlParams = {
  key: string;
  filename: string;
  inline: boolean;
};

export async function createDownloadUrl({
  key,
  filename,
  inline,
}: CreateDownloadUrlParams): Promise<string> {
  const disposition = inline ? "inline" : "attachment";

  const command = new GetObjectCommand({
    Bucket: env.STORAGE_BUCKET,
    Key: key,
    ResponseContentDisposition: `${disposition}; filename="${sanitizeFilename(filename)}"`,
  });

  return getSignedUrl(s3, command, { expiresIn: DOWNLOAD_URL_TTL_SECONDS });
}

export type StoredObjectInfo = {
  sizeBytes: number;
  contentType: string | null;
};

function isNotFound(error: unknown): boolean {
  return (
    error instanceof S3ServiceException &&
    (error.name === "NotFound" || error.$metadata.httpStatusCode === 404)
  );
}

export async function headObject(key: string): Promise<StoredObjectInfo | null> {
  try {
    const response = await s3.send(
      new HeadObjectCommand({ Bucket: env.STORAGE_BUCKET, Key: key }),
    );

    return {
      sizeBytes: response.ContentLength ?? 0,
      contentType: response.ContentType ?? null,
    };
  } catch (error) {
    if (isNotFound(error)) return null;

    logger.error({ err: error, event: "storage.head_failed" }, "Storage head request failed");
    throw new ProviderError();
  }
}

async function getObjectStream(key: string): Promise<Readable> {
  let body: unknown;

  try {
    const response = await s3.send(new GetObjectCommand({ Bucket: env.STORAGE_BUCKET, Key: key }));
    body = response.Body;
  } catch (error) {
    if (error instanceof S3ServiceException && error.name === "NoSuchKey") {
      throw new NotFoundError("The stored file is missing.");
    }

    logger.error({ err: error, event: "storage.get_failed" }, "Storage get request failed");
    throw new ProviderError();
  }

  if (!(body instanceof Readable)) throw new ProviderError();

  return body;
}

export async function computeObjectSha256(key: string): Promise<string> {
  const hash = createHash("sha256");
  for await (const chunk of await getObjectStream(key)) hash.update(chunk as Uint8Array);

  return hash.digest("hex");
}

type PutObjectParams = {
  key: string;
  body: Buffer;
  contentType: string;
};

export async function putObject({ key, body, contentType }: PutObjectParams): Promise<void> {
  try {
    await s3.send(
      new PutObjectCommand({
        Bucket: env.STORAGE_BUCKET,
        Key: key,
        Body: body,
        ContentType: contentType,
        ContentLength: body.length,
      }),
    );
  } catch (error) {
    logger.error({ err: error, event: "storage.put_failed" }, "Storage put request failed");
    throw new ProviderError();
  }
}

export async function downloadObject(key: string): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of await getObjectStream(key)) chunks.push(Buffer.from(chunk as Uint8Array));

  return Buffer.concat(chunks);
}

export async function deleteObject(key: string): Promise<void> {
  try {
    await s3.send(new DeleteObjectCommand({ Bucket: env.STORAGE_BUCKET, Key: key }));
  } catch (error) {
    logger.error({ err: error, event: "storage.delete_failed" }, "Storage delete request failed");
    throw new ProviderError();
  }
}
