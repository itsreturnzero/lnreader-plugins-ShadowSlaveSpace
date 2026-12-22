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
        path: 'chapters/', // Update if the chapter list is on the homepage ('')
        cover: '', // Optional: paste a direct image URL for the cover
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

    // Finds all links pointing to /chapters/...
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
      status: NovelStatus.Ongoing,
      chapters,
    };
  }

  async parseChapter(chapterPath: string): Promise<string> {
    const body = await fetchApi(this.site + chapterPath).then(r => r.text());
    const $ = parseHTML(body);

    // Inspect a chapter page (F12) and replace 'article, main, .chapter-content'
    // with the exact class/tag holding the chapter paragraphs if needed
    const content = $('article, main, .chapter-content').first();
    content.find('script, style, nav, button').remove();

    return content.html() || '';
  }
}

export default new ShadowSlaveSpace();
