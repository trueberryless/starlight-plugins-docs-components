import type { MarkdownHeading } from "astro";

import hideooFallback from "./fallback/hideoo.json";
import trueberrylessFallback from "./fallback/trueberryless.json";
import { toCapitalCase } from "./text";

export const trueberrylessResourcesUrl =
  "https://gist.githubusercontent.com/trueberryless/7ed4110d6f4cf4d2517d98dfcc035705/raw";

export const hideooResourcesUrl =
  "https://gist.githubusercontent.com/HiDeoo/3882c01c3618180c9a834b8d06a9e7c5/raw";

const FETCH_ATTEMPTS = 2;
const FETCH_TIMEOUT_MS = 10_000;

const fallbackResources = new Map<string, Resources>([
  [trueberrylessResourcesUrl, trueberrylessFallback],
  [hideooResourcesUrl, hideooFallback],
]);

const resourcesCache = new Map<string, Promise<Resources>>();

export async function getResourceTypes(
  resourcesUrl: string = trueberrylessResourcesUrl
): Promise<ResourceType[]> {
  const resources = await fetchResources(resourcesUrl);
  return Object.keys(resources);
}

export async function getResourceEntries(
  type: ResourceType,
  resourcesUrl: string = trueberrylessResourcesUrl,
  githubOrg: string = "trueberryless"
): Promise<ResourceEntry[]> {
  const resources = await fetchResources(resourcesUrl);
  return resolveResourceEntries(resources[type] ?? [], githubOrg);
}

export async function getResourceSections(
  resourcesUrl: string = trueberrylessResourcesUrl
): Promise<ResourceSection[]> {
  return resolveResourceSections(await getResourceTypes(resourcesUrl));
}

export function resolveResourceEntries(
  resources: Resource[],
  githubOrg: string
): ResourceEntry[] {
  return resources.map((resource) => ({
    href: resource.url ?? `https://github.com/${githubOrg}/${resource.name}`,
    title: resource.name,
    description: resource.description,
  }));
}

export function resolveResourceSections(
  types: ResourceType[]
): ResourceSection[] {
  return types.map((type) => ({ type, label: toCapitalCase(type) }));
}

export function resolveResourceHeadings(
  types: ResourceType[]
): MarkdownHeading[] {
  return resolveResourceSections(types).map(({ type, label }) => ({
    depth: 2,
    slug: type,
    text: label,
  }));
}

function fetchResources(resourcesUrl: string): Promise<Resources> {
  let resources = resourcesCache.get(resourcesUrl);

  if (!resources) {
    resources = fetchResourcesWithFallback(resourcesUrl);
    resourcesCache.set(resourcesUrl, resources);
  }

  return resources;
}

async function fetchResourcesWithFallback(
  resourcesUrl: string
): Promise<Resources> {
  let lastError: unknown;

  for (let attempt = 0; attempt < FETCH_ATTEMPTS; attempt++) {
    try {
      const response = await fetch(resourcesUrl, {
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });
      if (!response.ok) {
        throw new Error(`Unexpected response status ${response.status}.`);
      }

      return (await response.json()) as Resources;
    } catch (error) {
      lastError = error;
    }
  }

  const fallback = fallbackResources.get(resourcesUrl);

  console.warn(
    `[@trueberryless/starlight-plugins-docs-components] Failed to fetch resources from \`${resourcesUrl}\`. Using ${fallback ? "the bundled" : "an empty"} list instead.`,
    lastError
  );

  return fallback ?? {};
}

interface Resource {
  name: string;
  description: string;
  url?: string;
}

export interface ResourceEntry {
  href: string;
  title: string;
  description: string;
}

export interface ResourceSection {
  type: ResourceType;
  label: string;
}

export type ResourceType = string;

type Resources = Record<ResourceType, Resource[]>;
