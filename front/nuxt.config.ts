import { join } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = fileURLToPath(new URL(".", import.meta.url));

const r2PublicUrl = process.env.NUXT_R2_PUBLIC_URL || "";

const isDev = process.env.NODE_ENV !== "production";

const breakpoints = {
	mobile: 767,
	tablet: 1279,
	laptop: 1439,
	desktop: 999999,
};

// Домены Метрики для CSP: сам tag.js проходит по strict-dynamic, а пиксели,
// запросы и вебвизор нужно разрешить явно
const yandexMetrika = {
	http: ["https://mc.yandex.ru", "https://mc.yandex.com"],
	ws: ["wss://mc.yandex.ru", "wss://mc.yandex.com"],
};

const videoEmbeds = [
	"https://www.youtube.com",
];

// статику и картинки лимитом не считаем: одна страница тянет десятки файлов
const noRateLimit = { security: { rateLimiter: false as const } };

export default defineNuxtConfig({
	compatibilityDate: "2025-07-15",

	devtools: { enabled: false },

	runtimeConfig: {
		session: {
			name: "admin_session",
			maxAge: 60 * 60 * 24 * 14,
			cookie: {
				httpOnly: true,
				sameSite: "lax",
				secure: process.env.NODE_ENV === "production",
			},
		},
		adminPassword: "",
		adminEmails: "",
		skeletonApiToken: "",
		r2: {
			accountId: "",
			accessKeyId: "",
			secretAccessKey: "",
			bucket: "",
			publicUrl: r2PublicUrl,
		},
	},

	// Modules
	modules: [
		"@nuxt/image",
		"@nuxt/icon",
		"@nuxtjs/device",
		"@nuxtjs/i18n",
		"@primevue/nuxt-module",
		"nuxt-auth-utils",
		"nuxt-security",
	],

	// Security
	security: {
		nonce: true,

		headers: {
			contentSecurityPolicy: {
				"default-src": ["'self'"],
				"script-src": [
					"'self'",
					"'nonce-{{nonce}}'",
					"'strict-dynamic'",
					"https:",
				],
				"script-src-attr": [
					"'unsafe-hashes'",
					"'sha256-bwK6T5wZVTANitXbrTsel7kl/PyCjCd/Dq5Qoz3imjM='",
				],
				"style-src": ["'self'", "'unsafe-inline'"],
				"img-src": ["'self'", "data:", "blob:", "https:"],
				"font-src": ["'self'", "data:"],
				"connect-src": [
					"'self'",
					...yandexMetrika.http,
					...yandexMetrika.ws,
				],
				"frame-src": ["'self'", ...yandexMetrika.http, ...videoEmbeds],
				"object-src": ["'none'"],
				"base-uri": ["'none'"],
				"form-action": ["'self'"],
				"frame-ancestors": ["'self'"],
				"upgrade-insecure-requests": false,
			},
			crossOriginEmbedderPolicy: false,
			xContentTypeOptions: false,
			xFrameOptions: false,
			referrerPolicy: false,
		},

		rateLimiter: {
			tokensPerInterval: 300,
			interval: 5 * 60 * 1000,
			ipHeader: isDev ? undefined : "x-real-ip",
		},
		requestSizeLimiter: false,
		xssValidator: false,
		removeLoggers: false,
	},

	routeRules: {
		"/_nuxt/**": noRateLimit,
		"/_ipx/**": noRateLimit,

		"/api/v1/auth/login": {
			security: {
				rateLimiter: {
					tokensPerInterval: 10,
					interval: 15 * 60 * 1000,
				},
			},
		},
	},

	// PrimeVue
	primevue: {
		autoImport: true,
		components: {
			prefix: "Prime",
		},
		// тему импортируем модулем, а не через options.theme: иначе весь пресет
		// сериализуется в runtimeConfig.public и попадает в HTML каждой
		// страницы (~130 КБ window.__NUXT__.config)
		importTheme: {
			as: "PrimeTheme",
			from: join(rootDir, "app/assets/data/primevue-theme.ts"),
		},
	},

	// I18n
	i18n: {
		baseUrl: `https://${process.env.SITE_HOST}/`,
		strategy: "no_prefix",
		defaultLocale: "en",
		locales: [
			{ code: "en", language: "en-US", name: "EN", file: "en.json" },
			{ code: "ru", language: "ru-Ru", name: "RU", file: "ru.json" },
		],
		detectBrowserLanguage: {
			useCookie: true,
			cookieKey: "i18n_redirected",
			redirectOn: "root",
		},
	},

	// Icons
	icon: {
		mode: "svg",
		customCollections: [
			{
				prefix: "icons",
				dir: "./assets/icons",
			},
		],
	},

	// Auto import UI components
	components: [
		{
			path: "~/components",
			extensions: [".vue"],
			pathPrefix: false,
		},
	],

	// Nuxt images module
	image: {
		screens: { ...breakpoints, desktop: 1920 },

		domains: r2PublicUrl ? [r2PublicUrl] : [],

		ipx: {
			fs: {
				dir: join(rootDir, isDev ? "public" : ".output/public"),
			},
		},

		presets: {
			preview: {
				modifiers: {
					quality: 30,
					blur: 60,
				},
			},
		},
	}, // Image end

	nitro: {
		compressPublicAssets: true,
		experimental: {
			tasks: true,
		},
	},

	css: ["~/assets/style/style.scss"],

	vite: {
		build: {
			minify: "esbuild",
			commonjsOptions: {
				include: [/eventemitter3/, /quill-delta/, /node_modules/],
			},
		},
		optimizeDeps: {
			include: ["@vueuse/core", "quill-delta", "eventemitter3", "gsap"],
		},
		css: {
			preprocessorOptions: {
				scss: {
					additionalData: `
                        @use "~/assets/style/shared" as *;
                    `,
				},
			},
		},
	},
});
