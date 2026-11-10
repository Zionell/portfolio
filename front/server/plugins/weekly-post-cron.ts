import { Cron } from "croner";

// Встроенные scheduledTasks Nitro не умеют в таймзону и считают время
// по часам сервера, поэтому планируем сами: каждую субботу в 10:00 МСК.
// Еженедельно выходит только новостной дайджест: черновик сохраняется,
// в Telegram приходит ссылка на него в админке. Посты по скелетонам —
// вручную из админки
const WEEKLY_POST_CRON = "0 10 * * 6";

export default defineNitroPlugin((nitroApp) => {
	if (import.meta.prerender) return;

	const job = new Cron(
		WEEKLY_POST_CRON,
		{ name: "news-digest", timezone: "Europe/Moscow", protect: true },
		async () => {
			try {
				const post = await generateNewsDigest();

				console.info("[news-digest] создан черновик", post.id);
			} catch (error) {
				console.error("[news-digest] генерация не удалась", error);
			}
		},
	);

	// в dev при перезапуске сервера иначе копились бы дубли задачи
	nitroApp.hooks.hook("close", () => job.stop());
});
