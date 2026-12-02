import json
from pathlib import Path

RELEASE_FILE = Path(__file__).with_name('release.json')
RELEASE = json.loads(RELEASE_FILE.read_text(encoding='utf-8'))
VERSION = RELEASE['version']
