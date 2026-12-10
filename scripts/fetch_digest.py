import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from backend.digest import DIGEST_DIR, build_digest, fetch_all_sources, load_sources


def main():
    sources = load_sources()
    fetched = fetch_all_sources(sources)
    digest = build_digest(fetched)
    DIGEST_DIR.mkdir(parents=True, exist_ok=True)
    (DIGEST_DIR / f"{digest['date']}.json").write_text(json.dumps(digest, ensure_ascii=False, indent=2), encoding='utf-8')
    (DIGEST_DIR / 'latest.json').write_text(json.dumps(digest, ensure_ascii=False, indent=2), encoding='utf-8')
    counts = {source['id']: len(entries) for source, entries in fetched}
    print(f"已生成 {digest['date']} 的每日精选，共 {len(digest['entries'])} 条。")
    for source in sources:
        print(f"  - {source['name']}: {counts.get(source['id'], 0)} 条")
    return 0


if __name__ == '__main__':
    sys.exit(main())
