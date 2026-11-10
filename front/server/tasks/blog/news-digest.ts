// npx nuxi task run blog:news-digest — при запущенном dev-сервере
export default defineTask({
	meta: {
		name: "blog:news-digest",
		description:
			"Новостная сводка о разработке за неделю → черновик + Telegram",
	},
	async run() {
		const post = await generateNewsDigest();

		return { result: { id: post.id, slug: post.slug, title: post.title } };
	},
});
