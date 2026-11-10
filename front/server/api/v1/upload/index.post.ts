// Потолок на файл; client_max_body_size 30M на location /api/v1/upload
// в nginx взят с запасом
const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;

export default defineEventHandler(async (event) => {
	const parts = await readMultipartFormData(event);
	const file = parts?.find((part) => part.name === "file" && part.filename);

	if (!file?.data?.length) {
		throw createError({ statusCode: 400, statusMessage: "File is required" });
	}

	// Формат определяем сами по имени файла: MIME присылает клиент, и
	// доверять ему нельзя
	const ext = resolveUploadExtension(file.filename);

	if (!ext || !file.type?.startsWith("image/")) {
		throw createError({
			statusCode: 415,
			statusMessage: "Only jpg, png, webp, avif and gif are allowed",
		});
	}

	if (file.data.length > MAX_UPLOAD_BYTES) {
		throw createError({
			statusCode: 413,
			statusMessage: `File is too large, limit is ${MAX_UPLOAD_BYTES / 1024 / 1024}MB`,
		});
	}

	try {
		return { url: await storeUpload(file.data, ext) };
	} catch (error) {
		console.error("[upload] не удалось сохранить файл", error);

		throw createError({
			statusCode: 500,
			statusMessage: "Failed to save the file",
		});
	}
});
