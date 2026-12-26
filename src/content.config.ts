import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';

// 沿用 Hugo 的路径规则（小写、空格转连字符），保证旧链接和评论不失效
const toSlug = (entry: string) =>
  entry.replace(/\.md$/, '').toLowerCase().replace(/\s+/g, '-');

const sections = defineCollection({
  loader: file('./src/content/sections.yaml'),
  schema: z.object({
    title: z.string(),
    category: z.string(),
    weight: z.number().optional(),
  }),
});

const posts = defineCollection({
  loader: glob({
    base: './src/content',
    pattern: '**/*.md',
    generateId: ({ entry }) => toSlug(entry),
  }),
  // strictObject：字段名拼错（如 darft）时构建报错，而不是被忽略
  schema: z.strictObject({
    title: z.string(),
    heading: z.string().optional(),
    date: z.coerce.date().optional(),
    weight: z.number().optional(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { sections, posts };
