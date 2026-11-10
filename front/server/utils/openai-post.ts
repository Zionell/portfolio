import OpenAI from "openai";
import {
	coverPrompt,
	DIGEST_INSTRUCTIONS,
	digestInput,
	DRAFT_INSTRUCTIONS,
	PR_INSTRUCTIONS,
	prInput,
	topicInput,
} from "../prompts/post";

// Скелетон из PR: пост пишется о ходе работы над проектом
export interface IPostDraftPr {
	repoName: string | null;
	projectName: string | null;
	projectDescription: string | null;
	commits: string;
}

// Новостная сводка за период: даты YYYY-MM-DD включительно
export interface IPostDraftDigest {
	from: string;
	to: string;
}

export interface IPostDraftInput {
	// для темы — заголовок и excerpt поста, для PR — название и описание PR,
	// для дайджеста — подсказка о теме, заголовок модель пишет сама
	title: string;
	excerpt: string;
	lang: string;
	pr?: IPostDraftPr | null;
	digest?: IPostDraftDigest | null;
}

export interface IPostDraft {
	// для PR и дайджеста модель сама придумывает заголовок и excerpt,
	// для темы возвращаются присланные
	title: string;
	excerpt: string;
	// html, при сохранении поста проходит через sanitizePostHtml
	content: string;
	readTime: number;
	// base64 без data:-префикса, как его отдаёт images.generate
	imageBase64: string | null;
}

interface ICoverInput {
	title: string;
	excerpt: string;
}

const DRAFT_TEXT_MODEL = "gpt-5.5";
const DRAFT_IMAGE_MODEL = "gpt-image-2";
const DRAFT_IMAGE_SIZE = "1920x640";

const createClient = (): OpenAI => {
	const apiKey = process.env.OPENAI_KEY;

	if (!apiKey) {
		throw new Error("OPENAI_KEY должен быть задан");
	}

	return new OpenAI({ apiKey });
};

const parseJson = <T>(text: string): Partial<T> => {
	try {
		return JSON.parse(text);
	} catch {
		throw new Error(`OpenAI вернул не JSON: ${text.slice(0, 200)}`);
	}
};

// Общая часть запросов: свежие факты о версиях и релизах модель берёт
// из веб-поиска, а не из памяти
const WEB_SEARCH_REQUEST = {
	model: DRAFT_TEXT_MODEL,
	service_tier: "default",
	reasoning: { mode: "standard", summary: "auto" },
	tools: [
		{
			type: "web_search",
			user_location: { type: "approximate" },
			search_context_size: "medium",
		},
	],
	store: true,
	include: ["reasoning.encrypted_content", "web_search_call.action.sources"],
} satisfies Partial<OpenAI.Responses.ResponseCreateParamsNonStreaming>;

interface IDraftText {
	title?: string;
	excerpt?: string;
	content: string;
	readTime: number;
}

type SchemaProperties = Record<string, { type: string }>;

// Ответ строго по JSON-схеме; в strict-режиме required обязан
// перечислять все поля
const requestStructured = async <T>(
	client: OpenAI,
	instructions: string,
	input: string,
	properties: SchemaProperties,
): Promise<Partial<T>> => {
	const response = await client.responses.create({
		...WEB_SEARCH_REQUEST,
		instructions,
		input,
		text: {
			format: {
				type: "json_schema",
				name: "post_draft",
				strict: true,
				schema: {
					type: "object",
					properties,
					required: Object.keys(properties),
					additionalProperties: false,
				},
			},
		},
	});

	return parseJson<T>(response.output_text);
};

const requestText = async (
	client: OpenAI,
	input: IPostDraftInput,
): Promise<IDraftText> => {
	const isPr = Boolean(input.pr);
	const isDigest = Boolean(input.digest);

	const parsed = await requestStructured<IDraftText>(
		client,
		isDigest
			? DIGEST_INSTRUCTIONS
			: isPr
				? PR_INSTRUCTIONS
				: DRAFT_INSTRUCTIONS,
		input.digest
			? digestInput({
					excerpt: input.excerpt,
					lang: input.lang,
					digest: input.digest,
				})
			: input.pr
				? prInput({
						title: input.title,
						excerpt: input.excerpt,
						lang: input.lang,
						pr: input.pr,
					})
				: topicInput(input),
		{
			...(isPr || isDigest
				? { title: { type: "string" }, excerpt: { type: "string" } }
				: {}),
			content: { type: "string" },
			readTime: { type: "integer" },
		},
	);

	if (!parsed.content) {
		throw new Error("В ответе OpenAI нет content");
	}

	return {
		title: parsed.title,
		excerpt: parsed.excerpt,
		content: parsed.content,
		readTime: Number(parsed.readTime) || 1,
	};
};

const requestCover = async (
	client: OpenAI,
	input: ICoverInput,
): Promise<string | null> => {
	const image = await client.images.generate({
		model: DRAFT_IMAGE_MODEL,
		prompt: coverPrompt(input),
		size: DRAFT_IMAGE_SIZE,
	});

	return image.data?.[0]?.b64_json || null;
};

export const fetchPostDraft = async (
	input: IPostDraftInput,
): Promise<IPostDraft> => {
	const client = createClient();

	// Для PR и дайджеста обложку рисуем по придуманным заголовку и excerpt:
	// название PR вроде «feat: update workflow» картинке ничего не говорит,
	// а о чём неделя, становится ясно только после поиска
	if (input.pr || input.digest) {
		const text = await requestText(client, input);
		const title = text.title || input.title;
		const excerpt = text.excerpt || input.excerpt;

		return {
			...text,
			title,
			excerpt,
			imageBase64: await requestCover(client, { title, excerpt }),
		};
	}

	const [text, imageBase64] = await Promise.all([
		requestText(client, input),
		requestCover(client, input),
	]);

	return { ...text, title: input.title, excerpt: input.excerpt, imageBase64 };
};
