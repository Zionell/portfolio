// Ручной запуск новостной сводки за неделю
export default defineEventHandler(async () => {
	try {
		return await generateNewsDigest();
	} catch (error) {
		console.error("[news-digest] генерация не удалась", error);

		throw createError({
			statusCode: 502,
			statusMessage: "Failed to generate digest",
		});
	}
});
