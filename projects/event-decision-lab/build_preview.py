"""Generate the standalone review file from the app sources. No dependencies."""
from pathlib import Path
root = Path(__file__).resolve().parent
html = (root / 'index.html').read_text()
html = html.replace('<link rel="stylesheet" href="style.css">', '<style>' + (root / 'style.css').read_text() + '</style>')
html = html.replace('<script src="model.js" defer></script><script src="app.js" defer></script>', '')
html = html.replace('<script src="engine.js" defer></script>', '')
html = html.replace('</body>', '<script type="application/json" id="convention-data">' + (root / 'convention-example.json').read_text() + '</script><script>' + (root / 'engine.js').read_text() + '</script><script>' + (root / 'model.js').read_text() + '</script><script>' + (root / 'app.js').read_text() + '</script></body>')
base = 'https://lamariah.github.io/STUDIES_AND_RESEARCH/'
html = html.replace('href="../../"', 'href="' + base + '"')
for path in ['../event-cost-solver/', '../event-cost-optimization/', '../../reviews/event-model-audit.md', 'README.md']:
    target = {'../event-cost-solver/': base+'projects/event-cost-solver/', '../event-cost-optimization/': base+'projects/event-cost-optimization/', '../../reviews/event-model-audit.md': 'https://github.com/LaMariah/STUDIES_AND_RESEARCH/blob/event-decision-lab-review/reviews/event-model-audit.md', 'README.md': 'https://github.com/LaMariah/STUDIES_AND_RESEARCH/tree/event-decision-lab-review/projects/event-decision-lab'}[path]
    html = html.replace('href="'+path+'"', 'href="'+target+'"')
import re
from urllib.parse import urljoin
html = re.sub(r'href="(\.\./[^"]+)"', lambda m: 'href="'+urljoin(base+'projects/event-decision-lab/',m.group(1))+'"', html)
(root / 'preview.html').write_text(html)
print('Standalone preview generated')
