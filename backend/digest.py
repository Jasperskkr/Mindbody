import hashlib
import json
from datetime import date, datetime, timezone
from pathlib import Path
from xml.etree import ElementTree

import httpx

ROOT = Path(__file__).resolve().parents[1]
SOURCES_PATH = ROOT / 'backend' / 'digest_sources.json'
DIGEST_DIR = ROOT / 'local-data' / 'digest'

CATEGORY_INTRO = {
    'psychology': '心理健康相关科普，点开原文查看详情。',
    'wellness': '健康资讯，点开原文查看详情。',
    'tcm': '中医/养生相关，仅供科普参考，点开原文查看详情。',
}

ATOM_NS = '{http://www.w3.org/2005/Atom}'


def load_sources():
    return json.loads(SOURCES_PATH.read_text(encoding='utf-8'))


def _text(element, tag):
    node = element.find(tag)
    if node is not None and node.text:
        return node.text.strip()
    return None


def _atom_link(entry):
    for link in entry.findall(ATOM_NS + 'link'):
        if link.get('rel') in (None, 'alternate'):
            return link.get('href')
    return None


def parse_feed(xml_bytes, source):
    """解析 RSS 2.0 / Atom，返回 [{title, url, published_at}]。失败返回空列表。"""
    try:
        root = ElementTree.fromstring(xml_bytes)
    except (ElementTree.ParseError, TypeError):
        return []
    entries = []
    for item in root.iter('item'):
        title = _text(item, 'title')
        link = _text(item, 'link')
        if title and link:
            entries.append({'title': title, 'url': link, 'published_at': _text(item, 'pubDate')})
    for entry in root.iter(ATOM_NS + 'entry'):
        title = _text(entry, ATOM_NS + 'title')
        link = _atom_link(entry)
        if title and link:
            entries.append({'title': title, 'url': link, 'published_at': _text(entry, ATOM_NS + 'updated')})
    return entries


def _entry_id(source_id, url):
    return hashlib.sha1(f'{source_id}:{url}'.encode('utf-8')).hexdigest()[:16]


def build_digest(fetched, day=None, per_source=3):
    """fetched 为 [(source_dict, [raw_entry])]；去重、限量并生成原创导读。"""
    day = day or date.today().isoformat()
    seen = set()
    entries = []
    for source, raws in fetched:
        count = 0
        for raw in raws:
            if count >= per_source:
                break
            url = raw.get('url')
            if not url or url in seen:
                continue
            seen.add(url)
            entries.append({
                'id': _entry_id(source['id'], url),
                'sourceId': source['id'],
                'sourceName': source['name'],
                'category': source['category'],
                'title': raw['title'],
                'url': url,
                'publishedAt': raw.get('published_at'),
                'intro': f'「{source["name"]}」{CATEGORY_INTRO.get(source["category"], "科普内容，点开原文查看详情。")}',
                'evidenceLabel': source['evidenceLabel'],
            })
            count += 1
    return {
        'schemaVersion': 1,
        'date': day,
        'generatedAt': datetime.now(timezone.utc).isoformat(),
        'entries': entries,
    }


def fetch_source(source, client=None):
    close = False
    if client is None:
        client = httpx.Client(timeout=httpx.Timeout(20.0, connect=8.0), follow_redirects=True, trust_env=False)
        close = True
    try:
        response = client.get(source['rssUrl'])
        response.raise_for_status()
        if len(response.content) > 1_000_000:
            return []
        return parse_feed(response.content, source)
    except Exception:
        return []
    finally:
        if close:
            client.close()


def fetch_all_sources(sources=None, fetch_fn=None):
    sources = sources if sources is not None else load_sources()
    fetched = []
    for source in sources:
        raws = (fetch_fn or fetch_source)(source)
        fetched.append((source, raws))
    return fetched


def load_latest_digest():
    if not DIGEST_DIR.exists():
        return None
    dated = [path for path in DIGEST_DIR.glob('*.json') if path.name != 'latest.json']
    if not dated:
        return None
    dated.sort(reverse=True)
    try:
        return json.loads(dated[0].read_text(encoding='utf-8'))
    except Exception:
        return None
