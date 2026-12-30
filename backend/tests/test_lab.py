import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient

from lab import research
from lab.server import app


class LabTests(unittest.TestCase):
    def test_selective_follow_up(self):
        baseline = research.run('太极和睡眠', False)
        result = research.run('太极和睡眠')
        self.assertEqual((baseline['searches'], result['searches']), (2, 3))
        self.assertEqual(baseline['status'], '可对读概念')
        self.assertEqual(result['status'], '可对读研究设计')
        for d in research.DOMAINS:
            trace = result['domains'][d]
            self.assertEqual(trace['first'], baseline['domains'][d]['first'])
            self.assertLessEqual(len(trace['first']), result['topK'][d])
            citation = trace['citation']
            self.assertIn(citation['id'], [h['id'] for h in trace['first'] + trace['added']])
            card = next(c for c in research.kb.CARDS if c['id'] == citation['id'])
            self.assertEqual(citation['source'], card['source'])
            self.assertEqual(citation['sourceVersion'], card['sourceVersion'])
            self.assertEqual(citation['limit'], card['uncertainty'])
            self.assertEqual(citation['summary'], card['content'])
            self.assertTrue(citation['study']['doi'])
        psy, tcm = result['domains'].values()
        self.assertEqual(psy['query'], '睡眠研究')
        self.assertEqual([h['id'] for h in psy['added']], ['PSY-META-01'])
        self.assertIsNone(tcm['query'])
        self.assertEqual(tcm['citation']['id'], 'TCM-TRIAL-01')

    def test_budget_and_gaps(self):
        for topic, calls, status in (
            ('睡眠研究', 2, '可对读研究设计'), ('睡眠', 4, '可对读研究设计'),
            ('社会支持', 2, '只有单域材料'), ('太极拳', 2, '只有单域材料'),
            ('注意力', 2, '可对读概念'), ('天气预报', 2, '没有匹配材料')
        ):
            with self.subTest(topic=topic), patch.object(research, 'retrieve', wraps=research.retrieve) as spy:
                result = research.run(topic)
                self.assertEqual((spy.call_count, result['status']), (calls, status))
                for domain, trace in result['domains'].items():
                    if not trace['first']:
                        self.assertIsNone(trace['citation'])
                        self.assertIsNone(trace['query'])
                    for hit in trace['first']:
                        self.assertTrue(hit['matched'])
                        self.assertTrue(all(w in topic for w in hit['matched']))

    def test_reject_invented_cross_domain_and_unretrieved_ids(self):
        for invalid in ('made-up', 'TCM-TRIAL-01', 'PSY-WORRY-01', None):
            with patch.object(research, 'select', return_value=invalid), self.assertRaises(ValueError):
                research.run('睡眠研究')


class LabApiTests(unittest.TestCase):
    origin = 'http://127.0.0.1:8951'
    client = TestClient(app, base_url=origin)
    payload = {'topic': '太极和睡眠', 'followUp': True}

    def post(self, payload, origin=origin):
        return self.client.post('/api/experiment', json=payload, headers={'Origin': origin})

    def test_local_only(self):
        self.assertEqual(self.post(self.payload, 'https://example.org').status_code, 403)
        self.assertEqual(self.client.post('/api/experiment', json=self.payload).status_code, 403)
        res = self.post(self.payload)
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.headers['Cache-Control'], 'no-store')
        self.assertNotIn(self.payload['topic'], res.text)
        self.assertEqual(res.json()['knowledgeHash'], research.kb.KNOWLEDGE_HASH)

    def test_reject_extra_data_without_echo(self):
        for change in ({'records': 'synthetic'}, {'topic': ' '}, {'topic': 'x' * 101},
                       {'topic': '开方 synthetic'}, {'followUp': 'true'}):
            res = self.post({**self.payload, **change})
            self.assertEqual(res.status_code, 422)
            self.assertNotIn('synthetic', res.text)

    def test_stop_if_snapshot_changes(self):
        with patch.object(research.kb, 'ensure_current', side_effect=ValueError), patch.object(research, 'retrieve') as spy:
            self.assertEqual(self.post(self.payload).status_code, 503)
            spy.assert_not_called()
