import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { config } from "../config/env";

const DEFAULT_EXPIRY_SECONDS = 900; // 15 minutes

let cachedClient: S3Client | null = null;

export function isStorageConfigured(): boolean {
  return Boolean(
    config.s3Endpoint && config.s3Bucket && config.s3AccessKeyId && config.s3SecretAccessKey,
  );
}

function getS3Client(): S3Client {
  if (!isStorageConfigured()) {
    throw new Error("S3-compatible object storage is not configured");
  }

  if (!cachedClient) {
    cachedClient = new S3Client({
      endpoint: config.s3Endpoint,
      region: config.s3Region,
      // Required for Supabase Storage & MinIO S3-compatible endpoints.
      forcePathStyle: true,
      credentials: {
        accessKeyId: config.s3AccessKeyId!,
        secretAccessKey: config.s3SecretAccessKey!,
      },
    });
  }

  return cachedClient;
}

export async function createPresignedUploadUrl(
  storageKey: string,
  mimeType: string,
  expiresInSeconds = DEFAULT_EXPIRY_SECONDS,
): Promise<string> {
  const command = new PutObjectCommand({
    Bucket: config.s3Bucket,
    Key: storageKey,
    ContentType: mimeType,
  });
  return getSignedUrl(getS3Client(), command, { expiresIn: expiresInSeconds });
}

export async function createPresignedDownloadUrl(
  storageKey: string,
  expiresInSeconds = DEFAULT_EXPIRY_SECONDS,
): Promise<string> {
  const command = new GetObjectCommand({
    Bucket: config.s3Bucket,
    Key: storageKey,
  });
  return getSignedUrl(getS3Client(), command, { expiresIn: expiresInSeconds });
}

export async function deleteStoredObject(storageKey: string): Promise<void> {
  const command = new DeleteObjectCommand({
    Bucket: config.s3Bucket,
    Key: storageKey,
  });
  await getS3Client().send(command);
}
