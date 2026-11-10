import { api } from "~/assets/data/api.ts";

export const useAdminUpload = () => {
	const uploadFile = async (file: File): Promise<string> => {
		const body = new FormData();
		body.append("file", file, file.name);

		const response = await $fetch<{ url: string }>(api.admin.upload, {
			method: "POST",
			body,
		});
		return response.url;
	};

	return { uploadFile };
};
