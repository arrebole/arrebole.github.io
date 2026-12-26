import { getCollection, type CollectionEntry } from 'astro:content';

type Post = CollectionEntry<'posts'>;
type Section = CollectionEntry<'sections'>;

const byIndex = (a: Post | Section, b: Post | Section) =>
  (a.data.index ?? Number.MAX_SAFE_INTEGER) - (b.data.index ?? Number.MAX_SAFE_INTEGER);

const time = (post: Post) => post.data.date?.getTime() ?? 0;

/** 文章所在的专栏目录 */
const sectionId = (post: Post) => post.id.slice(0, Math.max(0, post.id.lastIndexOf('/')));

/** 已发布的文章：排除草稿和未来日期 */
export function getPublishedPosts() {
  const now = Date.now();
  return getCollection('posts', (post) => !post.data.draft && time(post) <= now);
}

/** 专栏和文章按 index 升序，文章同序时按日期升序。分类按首次出现的顺序排列。 */
export async function getDirectory() {
  const posts = await getPublishedPosts();
  const sections = (await getCollection('sections')).sort(byIndex);
  const ids = new Set(sections.map((s) => s.id));
  const orphan = posts.find((p) => !ids.has(sectionId(p)));
  if (orphan) {
    throw new Error(
      `文章 ${orphan.id} 所在的专栏「${sectionId(orphan)}」没有登记，请添加到 src/content/sections.yaml`,
    );
  }

  const names = [...new Set(sections.map((s) => s.data.category))];

  return names.map((name) => ({
    name,
    sections: sections
      .filter((s) => s.data.category === name)
      .map((s) => ({
        title: s.data.title,
        posts: posts
          .filter((p) => sectionId(p) === s.id)
          .sort((a, b) => byIndex(a, b) || time(a) - time(b)),
      })),
  }));
}

/** 固定用东八区，避免 CI 的 UTC 时区让日期差一天。返回 2006-01-02 15:04:05 */
export function formatDateTime(date: Date) {
  return date.toLocaleString('sv-SE', { timeZone: 'Asia/Shanghai' });
}

/** 返回 2006/01/02 */
export function formatDate(date: Date) {
  return formatDateTime(date).slice(0, 10).replaceAll('-', '/');
}

/** 中文按每分钟 500 字、其他语言按每分钟 213 词估算 */
export function readingTime(body = '') {
  const cjk = /\p{Script=Han}/gu;
  const chars = body.match(cjk)?.length ?? 0;
  const words = body.replace(cjk, ' ').match(/[\p{L}\p{N}]+/gu)?.length ?? 0;
  return Math.max(1, Math.ceil(chars / 500 + words / 213));
}
