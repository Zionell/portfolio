import type { IFormDataPostContent } from "#shared/types/blog.types";

interface IPostContentCreate {
	text: string | null;
	image: string | null;
	order: number;
}

// Дату считаем по Москве, как и крон автопостов: контейнер живёт в UTC,
// и ночью по Москве там ещё вчерашний день. en-CA даёт YYYY-MM-DD
export function todayDateString(): string {
	return new Date().toLocaleDateString("en-CA", {
		timeZone: "Europe/Moscow",
	});
}

// Сдвиг даты YYYY-MM-DD на days дней
export function shiftDateString(date: string, days: number): string {
	const value = new Date(`${date}T00:00:00Z`);
	value.setUTCDate(value.getUTCDate() + days);

	return value.toISOString().slice(0, 10);
}

const isEmptyHtml = (value: string): boolean => {
	return !value
		.replace(/<[^>]*>/g, "")
		.replace(/&nbsp;/g, " ")
		.trim();
};

/**
 * Приводит блоки из формы админки к виду, который ждёт prisma:
 * чистит html, выкидывает пустые блоки и перенумеровывает order.
 */
export function normalizePostContent(
	blocks?: IFormDataPostContent[],
): IPostContentCreate[] {
	if (!blocks?.length) return [];

	return blocks
		.map((block) => {
			const text = sanitizePostHtml(block.text);

			return {
				text: text && !isEmptyHtml(text) ? text : null,
				image: block.image?.trim() || null,
			};
		})
		.filter((block) => block.text || block.image)
		.map((block, index) => ({ ...block, order: index }));
}
