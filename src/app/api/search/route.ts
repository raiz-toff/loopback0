import { createSearchAPI } from 'fumadocs-core/search/server';
import { blog } from '@/lib/blog';
import { source } from '@/lib/source';

export const { GET } = createSearchAPI('advanced', {
  language: 'english',
  indexes: async () => {
    const docIndexes = await Promise.all(
      source.getPages().map(async (page) => {
        const structuredData =
          'load' in page.data && typeof page.data.load === 'function'
            ? (await page.data.load()).structuredData
            : page.data.structuredData;
        return {
          id: page.url,
          title: page.data.title,
          description: page.data.description,
          url: page.url,
          tag: 'docs',
          structuredData,
        };
      }),
    );

    const blogIndexes = await Promise.all(
      blog.getPages().map(async (page) => {
        const structuredData =
          'load' in page.data && typeof page.data.load === 'function'
            ? (await page.data.load()).structuredData
            : page.data.structuredData;
        return {
          id: page.url,
          title: page.data.title,
          description: page.data.description,
          url: page.url,
          tag: 'blog',
          structuredData,
        };
      }),
    );

    return [...docIndexes, ...blogIndexes];
  },
});
