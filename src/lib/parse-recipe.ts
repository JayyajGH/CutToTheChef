import { decode } from 'he';

import { Recipe } from '@/types/recipe';

const JSON_LD_BLOCK = /<script[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;

const FETCH_TIMEOUT_MS = 15000;

const USER_AGENT =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';

function isRecipeType(type: unknown): boolean {
  if (typeof type === 'string') return type === 'Recipe';
  if (Array.isArray(type)) return type.includes('Recipe');
  return false;
}

function findRecipeNode(value: unknown): Record<string, unknown> | undefined {
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findRecipeNode(item);
      if (found) return found;
    }
    return undefined;
  }
  if (value && typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    if (isRecipeType(obj['@type'])) {
      return obj;
    }
    if (Array.isArray(obj['@graph'])) {
      return findRecipeNode(obj['@graph']);
    }
  }
  return undefined;
}

function extractJsonLdNodes(html: string): unknown[] {
  const nodes: unknown[] = [];
  const regex = new RegExp(JSON_LD_BLOCK);
  let match: RegExpExecArray | null;
  while ((match = regex.exec(html))) {
    const raw = match[1].trim();
    if (!raw) continue;
    try {
      nodes.push(JSON.parse(raw));
    } catch {
      // Malformed JSON-LD block; skip it.
    }
  }
  return nodes;
}

function coerceStringArray(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.filter((item): item is string => typeof item === 'string');
  return [];
}

function extractStepItem(item: unknown): string[] {
  if (typeof item === 'string') {
    return [item];
  }
  if (item && typeof item === 'object') {
    const obj = item as Record<string, unknown>;
    if (Array.isArray(obj.itemListElement)) {
      return obj.itemListElement.flatMap(extractStepItem);
    }
    if (typeof obj.text === 'string') {
      return [obj.text];
    }
    if (typeof obj.name === 'string') {
      return [obj.name];
    }
  }
  return [];
}

function extractSteps(value: unknown): string[] {
  if (!value) return [];
  if (typeof value === 'string') {
    return value.split('\n');
  }
  if (Array.isArray(value)) {
    return value.flatMap(extractStepItem);
  }
  return extractStepItem(value);
}

function extractImage(value: unknown): string | undefined {
  if (!value) return undefined;
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) {
    for (const item of value) {
      const url = extractImage(item);
      if (url) return url;
    }
    return undefined;
  }
  if (typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    if (typeof obj.url === 'string') return obj.url;
    if (typeof obj.contentUrl === 'string') return obj.contentUrl;
  }
  return undefined;
}

function cleanText(value: string): string {
  return decode(value).replace(/\s+/g, ' ').trim();
}

export function parseRecipeHtml(html: string, sourceUrl: string): Recipe {
  const nodes = extractJsonLdNodes(html);

  let recipeNode: Record<string, unknown> | undefined;
  for (const node of nodes) {
    recipeNode = findRecipeNode(node);
    if (recipeNode) break;
  }

  if (!recipeNode) {
    throw new Error("Couldn't find a recipe on that page.");
  }

  const title = typeof recipeNode.name === 'string' ? cleanText(recipeNode.name) : '';
  const ingredients = coerceStringArray(recipeNode.recipeIngredient ?? recipeNode.ingredients)
    .map(cleanText)
    .filter(Boolean);
  const steps = extractSteps(recipeNode.recipeInstructions).map(cleanText).filter(Boolean);
  const image = extractImage(recipeNode.image);

  if (!title && ingredients.length === 0 && steps.length === 0) {
    throw new Error("Couldn't find a recipe on that page.");
  }

  return {
    title: title || 'Untitled recipe',
    ingredients,
    steps,
    sourceUrl,
    image,
  };
}

export async function fetchRecipe(url: string): Promise<Recipe> {
  const trimmed = url.trim();

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(trimmed);
  } catch {
    throw new Error('Please enter a valid recipe URL.');
  }
  if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
    throw new Error('Please enter a valid recipe URL.');
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(trimmed, {
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'text/html,application/xhtml+xml',
      },
      signal: controller.signal,
    });
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('The request timed out. Check the URL and try again.');
    }
    throw new Error('Could not reach that page. Check the URL and try again.');
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    throw new Error(`The page returned an error (${response.status}).`);
  }

  const html = await response.text();
  return parseRecipeHtml(html, trimmed);
}
