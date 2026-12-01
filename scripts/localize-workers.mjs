// Fork-local deployment overlay. Upstream files are left untouched for clean merges.
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const upstream = /(?:https?:\/\/(?:www\.)?(?:portwatch-vi\.xyz|4lwayz\.github\.io)(?:\/[^\s"'<>]*)?|https?:\/\/github\.com\/4lwayz\/portwatch-vi(?:\/[^\s"'<>]*)?|https?:\/\/fluxer\.gg\/OnlxqoHf|https?:\/\/x\.com\/intent\/user\?user_id=1132278337295069184)/gi;
const domain = 'https://portwatch.ai2n.dev/';
const repo = 'https://github.com/ai2n-dev/portwatch-vi-rus';
const ownUrl = (url) => {
  if (/^https?:\/\/github\.com\/4lwayz\/portwatch-vi(?:\/|$)/i.test(url)) return repo;
  if (/^https?:\/\/(?:www\.)?(?:portwatch-vi\.xyz|4lwayz\.github\.io)(?:\/|$)/i.test(url)) {
    const u = new URL(url);
    return domain + u.pathname.replace(/^\/(?:portwatch-vi\/)?/, '') + u.search + u.hash;
  }
  return '#';
};
const blocked = (value) => /fluxer\.gg\/OnlxqoHf|x\.com\/intent\/user\?user_id=1132278337295069184/i.test(value);
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const phrases = {
  'PortWatch VI home':'Главная PortWatch VI','Sections':'Разделы','Race':'Рейтинг','News':'Новости','Scoring':'Методика','Breadcrumb':'Навигация','More news':'Другие новости','All news':'Все новости','Live tracker':'Мониторинг','RSS feed':'RSS-лента','News RSS feed':'RSS-лента новостей','PortWatch VI news':'Новости PortWatch VI','GTA VI on PC: the news':'GTA VI на ПК: новости','GTA VI on PC news: leaks, takedowns and port progress':'GTA VI на ПК: новости и прогресс портирования','What\'s happening':'Что происходит','No stories yet.':'Пока нет новостей.','Links':'Ссылки','Sources':'Источники','Does GTA VI run on PC yet? See the live tracker.':'GTA VI уже работает на ПК? Следите за прогрессом.','Written automatically by Claude from the linked sources.':'Автоматически подготовлено Claude по источникам.','Reported by PortWatch; not yet confirmed by a public source.':'Сообщение PortWatch; публичного подтверждения пока нет.','An announcement from PortWatch about the site itself.':'Объявление оригинального проекта PortWatch.','Written by PortWatch from the linked sources.':'Материал PortWatch по указанным источникам.','Image: ':'Изображение: ','Fan-made tracker. Not affiliated with or endorsed by Rockstar Games, Take-Two or Microsoft. Grand Theft Auto and related marks belong to their owners. No game files, keys or executables are hosted or linked here.':'Неофициальный мониторинг. Не связан с Rockstar Games, Take-Two или Microsoft. Товарные знаки принадлежат их владельцам. Файлы игры, ключи и исполняемые файлы не размещаются.','Every PortWatch VI story about the leaked GTA VI build and PC ports: takedowns, legal news, scams and real port milestones, with links to the original reporting.':'Новости о GTA VI на ПК: удаления репозиториев, юридические события, предупреждения и прогресс портирования.','Takedowns, leaks, legal news, scams and real progress on running GTA VI on PC.':'Удаления, утечки, юридические новости, предупреждения и прогресс GTA VI на ПК.','Lab':'Лаборатория'
};
const translateFields = new Set(['title','dek','body','summary','highlights','blockers','desc','description','kind','approach','target','text','note','reason','pattern','label','lastSummary','signals','provenOn']);
export function localizeData(value, cache, field='') {
  if (Array.isArray(value)) return value.filter(v => !(v && typeof v==='object' && typeof v.url==='string' && blocked(v.url))).map(v=>localizeData(v,cache,field));
  if (value && typeof value==='object') return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,localizeData(v,cache,k)]));
  if (typeof value !== 'string') return value;
  if (/^https?:\/\//i.test(value)) return value.replace(upstream,ownUrl);
  const result = translateFields.has(field) && field !== 'kind' ? (cache[value] || value) : value;
  return result.replace(upstream,ownUrl);
}
export async function loadLocale() {
  const manual=JSON.parse(await readFile('localization/ru.json','utf8'));
  const cache=JSON.parse(await readFile('localization/cache.json','utf8').catch(()=> '{}'));
  const en=JSON.parse(await readFile('assets/i18n/en.json','utf8'));
  const dict=Object.fromEntries(Object.entries(en).map(([k,v])=>[k,manual[k]||cache[v]||v]));
  return {dict:{...dict,...manual},cache};
}
export async function localizeAssets(out,dict,cache) {
  const home=join(out,'index.html');
  let html=await readFile(home,'utf8');
  html=html.replace(/<a\b[^>]*class=["'][^"']*\b(?:follow-x|join-fx)\b[^"']*["'][^>]*>[\s\S]*?<\/a>/gi,'')
    .replace(/<aside\b[^>]*id=["']pinned["'][^>]*>[\s\S]*?<\/aside>/gi,'')
    .replace(/<!--\s*Linked by numeric account ID[\s\S]*?-->/gi,'')
    .replace(/<!--\s*Invite to the PortWatch Lab server[\s\S]*?-->/gi,'')
    .replace(/<p id="scout-status">&nbsp;<\/p>/, '<p id="scout-status"></p><p>Русская версия ai2n.dev · на основе проекта 4lwayz</p>');
  // The pinned element is expected by upstream JavaScript; keep a hidden empty container.
  html=html.replace(/<\/body>/,'<aside id="pinned" hidden></aside></body>');
  html=html.replace(/(<([a-z][\w-]*)\b[^>]*\bdata-i18n=["']([^"']+)["'][^>]*>)([^<]*)(<\/\2>)/gi,(m,a,tag,key,old,end)=>a+esc(dict[key]||old)+end);
  await writeFile(home,html);
  await writeFile(join(out,'data/pinned.json'),'null\n');
  await writeFile(join(out,'assets/js/pinned.js'),'export function fillPinned() {}\n');
  await writeFile(join(out,'assets/i18n/ru.json'),JSON.stringify(dict,null,2));
  let i18n=await readFile(join(out,'assets/js/i18n.js'),'utf8');
  i18n=i18n.replace(/export const LANGS = \[[\s\S]*?\];/,"export const LANGS = [{ code: 'ru', name: 'Русский', short: 'RU' }];")
    .replace(/export function pickLang\(\) \{[\s\S]*?\n\}/,"export function pickLang() { return 'ru'; }")
    .replace("let lang = 'en';","let lang = 'ru';")
    .replace("load('en').catch(() => ({}))","load('ru').catch(() => ({}))")
    .replace("if (lang !== 'en' && !own) lang = 'en';","if (!own) lang = 'ru';")
    .replace("dict = lang === 'en' ? en : own;","dict = own || en;")
    .replace("  mountPicker();","  // Russian-only site; no language selector.");
  await writeFile(join(out,'assets/js/i18n.js'),i18n);
  let theme=await readFile(join(out,'assets/js/theme.js'),'utf8');
  theme=theme.replace("system: 'System', light: 'Light', dark: 'Dark'","system: 'Системная', light: 'Светлая', dark: 'Тёмная'").replace("var PREFIX = 'Theme'","var PREFIX = 'Тема'");
  await writeFile(join(out,'assets/js/theme.js'),theme);
  // Lab requires a separate D1 and Fluxer application; don't send visitors to the upstream server.
  // Retain original implementation in source and its API; publish a localized status page until configured.
  await writeFile(join(out,'lab/index.html'),`<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Лаборатория · PortWatch VI</title><link rel="canonical" href="${domain}lab/"><link rel="stylesheet" href="../assets/css/style.css"><script src="../assets/js/theme.js"></script></head><body><main class="wrap page"><a class="more-link" href="../">← На главную</a><h1>Лаборатория PortWatch VI</h1><p class="sub">Рейтинг и статистика тестов сообщества доступны на главной странице.</p><p>Приём новых отчётов в русской версии пока не подключён. Для него необходима отдельная база данных и авторизация.</p><p><a class="more-link" href="../#race">Рейтинг сборок</a></p></main></body></html>`);
}
export function localizeHtml(html, dict, cache) {
  let result=html.replace(/<html lang="en">/g,'<html lang="ru">').replace(upstream,ownUrl);
  result=result.replace(/<a\b[^>]*href=["']#["'][^>]*>([^<]*)<\/a>/gi,'$1');
  // Translate static labels without changing routes, CSS classes, ids or program code.
  for (const [en,ru] of Object.entries(phrases).sort((a,b)=>b[0].length-a[0].length)) {
    result=result.replaceAll('>'+en+'<','>'+ru+'<').replaceAll('"'+en+'"','"'+ru+'"');
  }
  result=result.replace(/(<(?:title|h1|h2|p|span|small|label|button|option|a)\b[^>]*>)([^<>]+)(<\/[^>]+>)/gi,(m,a,s,b)=>{
    const key=s.trim();return cache[key]?a+esc(cache[key])+b:m;
  });
  return result;
}
export function localizeXml(xml) {
  return xml.replace(upstream,ownUrl).replace('<language>en</language>','<language>ru</language>').replace('PortWatch VI news','Новости PortWatch VI').replace('Takedowns, leaks, legal news, scams and real progress on running GTA VI on PC.',phrases['Takedowns, leaks, legal news, scams and real progress on running GTA VI on PC.']);
}
