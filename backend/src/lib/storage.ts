// Almacenamiento de imagenes en un servicio de objetos compatible con S3 (opcional "Imagenes en
// almacenamiento externo"). Usamos Supabase Storage, pero sirve igual para Amazon S3 o Cloudflare R2:
// solo cambian las variables S3_* del .env.
// En MongoDB se guarda UNICAMENTE la URL publica que devuelve uploadImage.
import { randomUUID } from "node:crypto";
import { DeleteObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

const config = {
  endpoint: process.env.S3_ENDPOINT,
  region: process.env.S3_REGION ?? "us-east-1",
  bucket: process.env.S3_BUCKET,
  publicUrl: process.env.S3_PUBLIC_URL?.replace(/\/+$/, ""), // sin "/" al final
  accessKeyId: process.env.S3_ACCESS_KEY_ID,
  secretAccessKey: process.env.S3_SECRET_ACCESS_KEY,
};

// Si faltan variables, el resto de la app funciona igual: solo la subida de imagenes responde 503.
export const isStorageConfigured = Boolean(
  config.endpoint && config.bucket && config.publicUrl && config.accessKeyId && config.secretAccessKey
);

if (!isStorageConfigured) {
  console.warn("[storage] faltan variables S3_* en el .env: la subida de imagenes esta desactivada");
}

// forcePathStyle: Supabase (y R2) usan <endpoint>/<bucket>/<key> en vez de <bucket>.<endpoint>/<key>.
const client = isStorageConfigured
  ? new S3Client({
      endpoint: config.endpoint,
      region: config.region,
      forcePathStyle: true,
      credentials: { accessKeyId: config.accessKeyId!, secretAccessKey: config.secretAccessKey! },
    })
  : null;

export const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

// URL publica de un objeto del bucket (el bucket es publico: no hace falta firmarla).
const publicUrlFor = (key: string) => `${config.publicUrl}/${key}`;

// true si la URL es de NUESTRO bucket. El schema de peliculas solo acepta estas URLs.
export function isOwnImageUrl(url: string): boolean {
  return Boolean(config.publicUrl) && url.startsWith(`${config.publicUrl}/`);
}

// Sube la imagen con un nombre unico (nunca se pisa otra) y devuelve su URL publica.
export async function uploadImage(folder: string, file: { buffer: Buffer; mimetype: string }): Promise<string> {
  if (!client) throw new Error("El almacenamiento de imagenes no esta configurado");
  const key = `${folder}/${randomUUID()}.${ALLOWED_IMAGE_TYPES[file.mimetype]}`;
  await client.send(
    new PutObjectCommand({
      Bucket: config.bucket,
      Key: key,
      Body: file.buffer,
      ContentType: file.mimetype,
      // El nombre es unico, asi que la imagen nunca cambia: el navegador la puede cachear un año.
      CacheControl: "public, max-age=31536000, immutable",
    })
  );
  return publicUrlFor(key);
}

// Borra una imagen del bucket a partir de su URL. "Best effort": si falla, se loguea y no rompe nada
// (lo importante, la pelicula, ya se guardo o se borro).
export async function deleteImageByUrl(url: string | null | undefined): Promise<void> {
  if (!client || !url || !isOwnImageUrl(url)) return;
  const key = url.slice(config.publicUrl!.length + 1);
  try {
    await client.send(new DeleteObjectCommand({ Bucket: config.bucket, Key: key }));
    console.log(`[storage] imagen borrada: ${key}`);
  } catch (error) {
    console.error(`[storage] no se pudo borrar ${key}:`, error);
  }
}
