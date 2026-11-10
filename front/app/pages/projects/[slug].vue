<script setup lang="ts">
import type { IProjectDetail } from "#shared/types/project.types";
import ProjectDetail from "~/components/projects/detail/ProjectDetail.vue";
import { api } from "~/assets/data/api.ts";

const route = useRoute();

const slug = computed(() => String(route.params.slug || ""));

const { data: project, error } = await useFetch<IProjectDetail>(
	() => `${api.projects}/${slug.value}`,
);

if (error.value || !project.value) {
	throw showError({
		status: 404,
		statusText: "Page Not Found",
	});
}

useSeoMeta({
	title: () => project.value?.name,
	description: () => project.value?.description,
	ogTitle: () => project.value?.name,
	ogDescription: () => project.value?.description,
	ogImage: () => project.value?.image || undefined,
});
</script>

<template>
	<ProjectDetail v-if="project" :project="project" />
</template>
