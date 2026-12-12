"""Reconcile historical saved vectors and category values without rerunning search."""
import importlib.util
import json
from pathlib import Path
root = Path(__file__).resolve().parents[1] / 'projects/event-cost-optimization'
spec = importlib.util.spec_from_file_location('legacy_event_model', root / 'src/model.py')
model = importlib.util.module_from_spec(spec)
spec.loader.exec_module(model)
data = json.loads((root / 'data/results.json').read_text())
for label in ['baseline', 'best']:
    calculated = model.breakdown(data[label]['vector'])
    for category, value in calculated.items():
        assert round(value, 2) == data[label]['cost'][category], (label, category)
    print(label, round(calculated['total'], 2), 'reconciles to saved categories')
