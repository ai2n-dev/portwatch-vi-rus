# Offline English-to-Russian translation. Only public display fields are translated.
# Cache keyed by exact original text, so hourly updates only translate new strings.
import json, pathlib, re
from argostranslate import package, translate

root=pathlib.Path(__file__).resolve().parent.parent
cache_file=root/'localization/cache.json'
cache=json.loads(cache_file.read_text()) if cache_file.exists() else {}
manual=json.loads((root/'localization/ru.json').read_text())
en=json.loads((root/'assets/i18n/en.json').read_text())
fields={'title','dek','body','summary','highlights','blockers','desc','description','approach','target','text','note','reason','pattern','label','lastSummary','signals','provenOn'}
texts=set()
def collect(v,field=''):
    if isinstance(v,dict):
        for k,x in v.items():
            if k not in {'ignored','scout'}: collect(x,k)
            elif k=='scout' and isinstance(x,dict): collect(x.get('lastSummary'),'lastSummary')
    elif isinstance(v,list):
        for x in v: collect(x,field)
    elif isinstance(v,str) and field in fields and re.search('[A-Za-z]{2,}',v) and not re.match(r'https?://',v): texts.add(v)
collect(json.loads((root/'data/tracker.json').read_text()))
for k,v in en.items():
    if k not in manual and not k.startswith(('ig.','board.')) and k not in ('hero.followX','hero.joinFx','footer.sponsor'): texts.add(v)
pending=sorted(texts-cache.keys())
if not pending:
    print('No new public text'); raise SystemExit(0)
installed=translate.get_installed_languages()
if not any(l.code=='en' and any(t.to_lang.code=='ru' for t in l.translations_from) for l in installed):
    package.update_package_index()
    candidates=[p for p in package.get_available_packages() if p.from_code=='en' and p.to_code=='ru']
    if not candidates: raise RuntimeError('English-Russian model unavailable')
    package.install_from_path(candidates[0].download())
for i,s in enumerate(pending):
    # Preserve placeholders, URLs, hardware identifiers and numeric values where possible.
    tokens=re.findall(r'\{\w+\}',s)
    ru=translate.translate(s,'en','ru')
    if not ru.strip() or any(ru.count(t)!=s.count(t) for t in set(tokens)):
        raise RuntimeError('Invalid translation for '+repr(s[:120]))
    cache[s]=ru
    if i%25==0: print(f'{i+1}/{len(pending)}')
cache_file.write_text(json.dumps(dict(sorted(cache.items())),ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
