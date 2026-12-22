import { load as parseHTML } from 'cheerio';
import { fetchApi } from '@libs/fetch';
import { Plugin } from '@typings/plugin';
import { NovelStatus } from '@libs/novelStatus';

class ShadowSlaveSpace implements Plugin.PluginBase {
  id = 'shadowslavespace';
  name = 'Shadow Slave Space';
  version = '1.0.0';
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

    $('a[href*="/chapters/"]').each((i, el) => {
      const name = $(el).text().trim();
      const href = $(el).attr('href');
      if (!name || !href) return;

      const path = href.replace(this.site, '').replace(/^\/+/, '');
      chapters.push({
        name,
        path,
        chapterNumber: i + 1,
      });
    });

    return {
      path: novelPath,
      name: 'Shadow Slave',
      author: 'Guiltythree',
      cover: 'https://manga.xtdz.top/shadow-slave/cover.webp',
      status: NovelStatus.Ongoing,
      chapters,
    };
  }

  async parseChapter(chapterPath: string): Promise<string> {
    const body = await fetchApi(this.site + chapterPath).then(r => r.text());
    const $ = parseHTML(body);

    const content = $('article .prose').first();
    content.find('script, style, nav, button').remove();

    return content.html() || '';
  }
}

export default new ShadowSlaveSpace();

