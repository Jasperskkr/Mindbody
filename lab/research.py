"""公开主题实验。状态仅限一次请求，检索复用已发布快照和统一排名。"""
from backend import knowledge as kb
from backend.engine import risk_kind
from backend.generated_ranking import rank_knowledge

DOMAINS = ('psychology', 'tcm')
STUDIES = {s['id']: s['study'] for s in kb.SNAPSHOT['sources'] if s.get('study')}


def retrieve(domain, query):
    # 空标签表示完全不引入每日记录。保留命中词用于解释，不在这里另写评分。
    cards = rank_knowledge(kb.CARDS, [], query, [domain], kb.TOP_K)
    return [{'id': c['id'], 'matched': [w for w in c['keywords'] if w in query]}
            for c in cards]


def is_study(card):
    return card['evidenceType'] == 'modern_research' and card['sourceId'] in STUDIES


def plan(domain, hits, catalog):
    """每域只可沿已命中词扩展一次，不能拿另一域的结论当查询。"""
    if not hits:
        return None, '首轮无命中，保留空缺。'
    if any(is_study(catalog[h['id']]) for h in hits):
        return None, '已找到研究卡，停止补查。'
    vocabulary = {w for c in catalog.values() if c['domain'] == domain and is_study(c)
                  for w in c['keywords']}
    for hit in hits:
        for word in hit['matched']:
            if word + '研究' in vocabulary:
                return word + '研究', f'缺少研究卡。用命中词「{word}」加「研究」补查本域。'
    return None, '缺少研究卡，当前词表没有对应的研究关键词。'


def collect(domain, topic, catalog, follow_up):
    first = retrieve(domain, topic)
    query, reason = plan(domain, first, catalog) if follow_up else (None, '单轮模式，只看首次检索。')
    extra = retrieve(domain, query) if query else []
    # 补查只新增研究卡。原始排名与新增证据分开，方便复现实验。
    seen = {h['id'] for h in first}
    added = [h for h in extra if h['id'] not in seen and is_study(catalog[h['id']])]
    return dict(first=first, reason=reason, query=query, added=added)


def select(pool):
    """生成器的输出契约限于本域候选 ID。第一课用可重放的规则代替模型。"""
    return next((c['id'] for c in pool if is_study(c)), pool[0]['id'] if pool else None)


def bind(domain, selected, pool):
    # 绝不接受生成器撰写的标题、结论、URL 或页码。只从本次候选回填。
    if not pool and selected is None:
        return None
    for card in pool:
        if card['domain'] == domain and card['id'] == selected:
            return dict(id=selected, version=card['version'], title=card['title'],
                        kind=card['evidenceType'], summary=card['content'],
                        limit=card['uncertainty'], sourceId=card['sourceId'],
                        sourceVersion=card['sourceVersion'], source=card['source'],
                        professionalReview=card['professionalReview']['status'],
                        study=STUDIES.get(card['sourceId']))
    raise ValueError('引用不在本次同域候选内')


def run(topic, follow_up=True):
    topic = topic.strip()
    if not 1 <= len(topic) <= 100 or risk_kind(topic):
        raise InvalidTopic
    kb.ensure_current()
    catalog = {c['id']: c for c in kb.CARDS}
    results = {}
    for domain in DOMAINS:
        trace = collect(domain, topic, catalog, follow_up)
        hits = trace['first'] + trace['added']
        pool = [catalog[h['id']] for h in hits]
        for hit, card in zip(hits, pool):
            hit.update(title=card['title'], kind=card['evidenceType'])
        results[domain] = dict(**trace, citation=bind(domain, select(pool), pool))

    cited = [r['citation'] for r in results.values() if r['citation']]
    if not cited:
        status = '没有匹配材料'
        note = '当前词表没有命中。可以缩短主题再试，不能据此认定没有相关研究。'
    elif len(cited) < 2:
        status = '只有单域材料'
        note = '另一域留空。不能从单侧材料推断两种理论之间的关系。'
    elif not all(c['study'] for c in cited):
        status = '可对读概念'
        note = '至少一侧缺少研究卡。可比较术语和语境，不能据此比较干预效果。'
    else:
        status = '可对读研究设计'
        note = '分别核对人群、对照和测量指标。两项研究未必回答同一个问题，不能拼接成因果链。'
    return dict(domains=results, status=status, note=note, knowledgeHash=kb.KNOWLEDGE_HASH,
                topK=kb.TOP_K, searches=2 + sum(bool(r['query']) for r in results.values()))


class InvalidTopic(ValueError):
    pass
