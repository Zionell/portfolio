// PrimeVue-модуль вставляет в <head> КАЖДОЙ страницы стили и тему всех
// компонентов библиотеки (~470 КБ инлайн-CSS, ~180 тегов <style>).
// На публичных страницах PrimeVue не используется — вырезаем, оставляем
// только админке и логину. При клиентском переходе в админку компоненты
// догрузят свои стили сами.
// Работаем по готовому HTML (render:response) и ищем по data-primevue-style-id:
// так не зависим от порядка плагинов и от nonce, который дописывает nuxt-security.
const PRIME_ROUTES = /^\/(admin|login)(\/|$|\?)/;
const PRIME_STYLE_TAG =
	/<style\b[^>]*\bdata-primevue-style-id="[^"]*"[^>]*>[\s\S]*?<\/style>/g;

export default defineNitroPlugin((nitroApp) => {
	nitroApp.hooks.hook("render:response", (response, { event }) => {
		if (PRIME_ROUTES.test(event.path)) return;
		if (typeof response.body !== "string") return;
		if (!response.body.includes("data-primevue-style-id")) return;

		response.body = response.body.replace(PRIME_STYLE_TAG, "");
	});
});
