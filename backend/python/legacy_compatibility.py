import json
from pathlib import Path

LABELS = json.loads((Path(__file__).resolve().parents[2] / 'shared/config/legacyDomainLabels.json').read_text(encoding='utf-8'))
