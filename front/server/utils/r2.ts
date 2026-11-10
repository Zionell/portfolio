import {
	DeleteObjectCommand,
	PutObjectCommand,
	S3Client,
} from "@aws-sdk/client-s3";

export const R2_UPLOADS_PREFIX = "uploads/";

let client: S3Client | null = null;

const r2Config = () => {
	const { r2 } = useRuntimeConfig();

	if (!r2.accountId || !r2.accessKeyId || !r2.secretAccessKey || !r2.bucket || !r2.publicUrl) {
		throw new Error(
			"R2 не настроен: нужны NUXT_R2_ACCOUNT_ID, NUXT_R2_ACCESS_KEY_ID, NUXT_R2_SECRET_ACCESS_KEY, NUXT_R2_BUCKET, NUXT_R2_PUBLIC_URL",
		);
	}

	return { ...r2, publicUrl: r2.publicUrl.replace(/\/+$/, "") };
};

const r2Client = () => {
	if (client) return client;

	const { accountId, accessKeyId, secretAccessKey } = r2Config();

	client = new S3Client({
		region: "auto",
		endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
		credentials: { accessKeyId, secretAccessKey },
	});

	return client;
};

export const uploadsPublicBase = () => `${r2Config().publicUrl}/${R2_UPLOADS_PREFIX}`;

export const putUpload = async (
	name: string,
	body: Buffer,
	contentType: string,
): Promise<string> => {
	const { bucket } = r2Config();

	await r2Client().send(
		new PutObjectCommand({
			Bucket: bucket,
			Key: `${R2_UPLOADS_PREFIX}${name}`,
			Body: body,
			ContentType: contentType,
			CacheControl: "public, max-age=31536000, immutable",
		}),
	);

	return `${uploadsPublicBase()}${name}`;
};

export const deleteUploadObject = async (name: string) => {
	const { bucket } = r2Config();

	await r2Client().send(
		new DeleteObjectCommand({
			Bucket: bucket,
			Key: `${R2_UPLOADS_PREFIX}${name}`,
		}),
	);
};
