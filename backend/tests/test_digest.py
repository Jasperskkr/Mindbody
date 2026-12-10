import json
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

from fastapi.testclient import TestClient

from backend.app import app
from backend.digest import build_digest, load_latest_digest, load_sources, parse_feed

RSS_FIXTURE = b'''<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>Test</title>
<item><title>First item</title><link>https://example.com/1</link><pubDate>Mon, 01 Jan 2024 00:00:00 GMT</pubDate></item>
<item><title>Second item</title><link>https://example.com/2</link><pubDate>Mon, 02 Jan 2024 00:00:00 GMT</pubDate></item>
</channel></rss>'''

ATOM_FIXTURE = b'''<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom"><title>Test</title>
<entry><title>Atom item</title><link href="https://example.com/atom"/><updated>2024-01-01T00:00:00Z</updated></entry>
</feed>'''


class DigestTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)

    def test_sources_are_complete_and_valid(self):
        sources = load_sources()
        self.assertGreaterEqual(len(sources), 2)
        for source in sources:
            self.assertIn(source['category'], ('psychology', 'wellness', 'tcm'))
            self.assertTrue(source['rssUrl'].startswith('http'))
            self.assertTrue(source['name'] and source['evidenceLabel'] and source['licenseNote'])

    def test_parse_feed_rss_and_atom(self):
        rss = parse_feed(RSS_FIXTURE, {'id': 'x', 'name': 'X', 'category': 'wellness'})
        self.assertEqual([item['title'] for item in rss], ['First item', 'Second item'])
        self.assertEqual(rss[0]['url'], 'https://example.com/1')
        atom = parse_feed(ATOM_FIXTURE, {'id': 'x', 'name': 'X', 'category': 'wellness'})
        self.assertEqual([item['title'] for item in atom], ['Atom item'])
        self.assertEqual(atom[0]['url'], 'https://example.com/atom')

    def test_build_digest_dedupes_limits_and_adds_intro(self):
        source = {'id': 's', 'name': '示例源', 'category': 'psychology', 'evidenceLabel': '心理'}
        raws = [{'title': 'A', 'url': 'https://e.com/a'}, {'title': 'B', 'url': 'https://e.com/b'},
                {'title': 'C', 'url': 'https://e.com/c'}, {'title': 'D', 'url': 'https://e.com/d'}]
        digest = build_digest([(source, raws)], day='2026-12-10', per_source=2)
        self.assertEqual(len(digest['entries']), 2)
        self.assertEqual(digest['date'], '2026-12-10')
        self.assertIn('点开原文', digest['entries'][0]['intro'])
        dup = [{'title': 'A', 'url': 'https://e.com/a'}]
        digest2 = build_digest([(source, raws), ({**source, 'id': 's2'}, dup)], day='2026-12-10', per_source=5)
        urls = [entry['url'] for entry in digest2['entries']]
        self.assertEqual(len(urls), len(set(urls)))

    def test_load_latest_digest_reads_newest_file(self):
        with TemporaryDirectory() as tmp:
            with patch('backend.digest.DIGEST_DIR', Path(tmp)):
                self.assertIsNone(load_latest_digest())
                for day in ['2026-12-09', '2026-12-10']:
                    (Path(tmp) / f'{day}.json').write_text(json.dumps({'date': day, 'entries': [day]}), encoding='utf-8')
                self.assertEqual(load_latest_digest()['date'], '2026-12-10')

    def test_digest_endpoint_returns_empty_then_fixture(self):
        with patch('backend.app.load_latest_digest', return_value=None):
            result = self.client.get('/api/digest')
            self.assertEqual(result.status_code, 200)
            self.assertEqual(result.json()['entries'], [])
        fixture = {'schemaVersion': 1, 'date': '2026-12-10', 'generatedAt': 'x',
                   'entries': [{'id': '1', 'title': 'T', 'category': 'wellness'}]}
        with patch('backend.app.load_latest_digest', return_value=fixture):
            result = self.client.get('/api/digest')
            self.assertEqual(result.status_code, 200)
            self.assertEqual(result.json()['date'], '2026-12-10')


if __name__ == '__main__':
    unittest.main()
