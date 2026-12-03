import { defineCollection, z } from 'astro:content';

const articulos = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    date: z.date(),
    author: z.string(),
    source: z.string(),
    transparency_note: z.string(),
    description: z.string().optional(),
    image: z.string().optional(),
  }),
});

const mdm = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    date: z.date(),
    description: z.string().optional(),
  }),
});

export const collections = { articulos, mdm };