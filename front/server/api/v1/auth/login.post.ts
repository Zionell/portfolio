export default defineEventHandler(async (event) => {
	const body = await readBody<{ email?: string; password?: string }>(event);
	const config = useRuntimeConfig(event);
	const { adminPassword } = config;
	const adminEmails = parseAdminEmails(config.adminEmails);

	const email = normalizeEmail(body?.email);
	const password = typeof body?.password === "string" ? body.password : "";

	if (!adminPassword) {
		throw createError({
			statusCode: 500,
			statusMessage: "NUXT_ADMIN_PASSWORD is not set",
		});
	}

	if (!adminEmails.length) {
		throw createError({
			statusCode: 500,
			statusMessage: "NUXT_ADMIN_EMAILS is not set",
		});
	}

	if (!adminEmails.includes(email) || !safeEqual(password, adminPassword)) {
		await new Promise((resolve) => setTimeout(resolve, 400));

		throw createError({
			statusCode: 401,
			statusMessage: "Invalid credentials",
		});
	}

	await setUserSession(event, { user: { email } });

	return { email };
});
