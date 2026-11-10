import { randomBytes } from "node:crypto";
import { extname } from "node:path";

// Всё, что грузится из админки, лежит в Cloudflare R2 (см. utils/r2.ts)

export const MIME_BY_EXT: Record<string, string> = {
	".jpg": "image/jpeg",
	".jpeg": "image/jpeg",
	".png": "image/png",
	".webp": "image/webp",
	".avif": "image/avif",
	".gif": "image/gif",
};

export const resolveUploadExtension = (filename?: string): string | null => {
	const ext = extname(filename || "").toLowerCase();

	return ext in MIME_BY_EXT ? ext : null;
};

// Имя генерируем сами: клиентскому имени доверять нельзя, а случайное
// имя позволяет кешировать файл навсегда
export const storeUpload = (buffer: Buffer, ext: string): Promise<string> => {
	const name = `${randomBytes(12).toString("base64url")}${ext}`;

	return putUpload(name, buffer, MIME_BY_EXT[ext]!);
};

type MaybeUrl = string | null | undefined;

// Удаляем только свои загрузки: в полях картинок бывают и ссылки на
// public/images, и внешние адреса
export const deleteUploads = async (urls: MaybeUrl[]) => {
	const prefix = uploadsPublicBase();

	for (const url of new Set(urls)) {
		if (!url?.startsWith(prefix)) continue;

		const name = url.slice(prefix.length);

		// только плоские имена — никаких путей в чужие ключи бакета
		if (!name || name.includes("/")) continue;

		try {
			await deleteUploadObject(name);
		} catch (error) {
			// запись в БД уже сохранена, из-за мусора в бакете её не откатываем
			console.error("[uploads] не удалось удалить", url, error);
		}
	}
};

// Вызывать после успешной записи в БД: иначе при ошибке сохранения
// запись осталась бы со ссылкой на уже удалённый файл
export const deleteReplacedUploads = (before: MaybeUrl[], after: MaybeUrl[]) => {
	const kept = new Set(after.filter(Boolean));

	return deleteUploads(before.filter((url) => url && !kept.has(url)));
};
