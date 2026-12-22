import { load as parseHTML } from 'cheerio';
import { fetchApi } from '@libs/fetch';
import { Plugin } from '@typings/plugin';
import { NovelStatus } from '@libs/novelStatus';

const escapeHtml = (str: string) =>
  str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

class ShadowSlaveSpace implements Plugin.PluginBase {
  id = 'shadowslavespace';
  name = 'Shadow Slave Space';
  version = '1.0.3';
  icon = 'src/en/shadowslavespace/icon.png';
  site = 'https://shadowslave.space/';

  async popularNovels(): Promise<Plugin.NovelItem[]> {
    return [
      {
        name: 'Shadow Slave',
        path: 'chapters/',
        cover: 'https://manga.xtdz.top/shadow-slave/cover.webp',
      },
    ];
  }

  async searchNovels(searchTerm: string): Promise<Plugin.NovelItem[]> {
    if ('shadow slave'.includes(searchTerm.toLowerCase())) {
      return this.popularNovels();
    }
    return [];
  }

  async parseNovel(novelPath: string): Promise<Plugin.SourceNovel> {
    const body = await fetchApi(this.site + novelPath).then(r => r.text());
    const $ = parseHTML(body);

    const chapters: Plugin.ChapterItem[] = [];
    const seen = new Set<string>();

    $('a[href*="/chapters/"]').each((_, el) => {
      const href = $(el).attr('href');
      if (!href) return;

      const cleanedPath = href
        .replace(/^https?:\/\/shadowslave\.space/i, '')
        .replace(/[?#].*$/, '')
        .replace(/^\/+|\/+$/g, '');

      const numMatch = cleanedPath.match(/^chapters\/(\d+(?:\.\d+)?)$/);
      if (!numMatch) return;

      const chapterNumber = parseFloat(numMatch[1]);
      const normalizedPath = `${cleanedPath}/`;
      if (seen.has(normalizedPath)) return;
      seen.add(normalizedPath);

      let name = $(el).text().replace(/\s+/g, ' ').trim();
      const dupMatch = name.match(/^(.+?)\s*\1$/);
      if (dupMatch) {
        name = dupMatch[1].trim();
      }
      name = name.replace(/^Shadow Slave\s+/i, '').trim() || `Chapter ${chapterNumber}`;

      chapters.push({
        name,
        path: normalizedPath,
        chapterNumber,
      });
    });

    chapters.sort((a, b) => (a.chapterNumber ?? 0) - (b.chapterNumber ?? 0));

    return {
      path: novelPath,
      name: 'Shadow Slave',
      author: 'Guiltythree',
      cover: 'https://manga.xtdz.top/shadow-slave/cover.webp',
      summary:
        "Growing up in poverty, Sunny never expected anything good from life. However, even he did not anticipate being chosen by the Nightmare Spell and becoming one of the Awakened - an elite group of people gifted with supernatural powers. Transported into a ruined magical world, he found himself facing against terrible monsters - and other Awakened - in a deadly battle of survival. What's worse, the divine power he received happened to possess a small, but potentially fatal side effect...",
      status: NovelStatus.Ongoing,
      chapters,
    };
  }

  async parseChapter(chapterPath: string): Promise<string> {
    const body = await fetchApi(this.site + chapterPath).then(r => r.text());
    const $ = parseHTML(body);

    const rawTitle = $('article h1, article h2').first().text().replace(/\s+/g, ' ').trim();
    const cleanTitle = rawTitle
      .replace(/^(Shadow Slave\s+)?Chapter\s+\d+\s*-\s*(Chapter\s+\d+\s*-\s*)?/i, '')
      .trim();

    const formattedTitle = cleanTitle
      ? /^chapter\b/i.test(cleanTitle)
        ? cleanTitle
        : `Chapter ${cleanTitle}`
      : '';

    const content = $('article .prose').first();
    content.find('script, style, nav, button').remove();

    content.children().each((_, el) => {
      const text = $(el).text().trim();
      if (/shadowslave\.space|read this chapter online/i.test(text)) {
        $(el).remove();
      }
    });

    const headingHtml = formattedTitle ? `<h2>${escapeHtml(formattedTitle)}</h2>\n` : '';
    return headingHtml + (content.html() || '');
  }
}

export default new ShadowSlaveSpace();
