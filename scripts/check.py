"""Check book chapter references and local QMD links; no network or dependencies."""
from pathlib import Path
import re
import sys
root = Path(__file__).resolve().parents[1]
config = (root / '_quarto.yml').read_text(encoding='utf-8')
chapters = re.findall(r'^\s*-\s+([^\s]+\.qmd)\s*$', config, re.M)
errors = []
for chapter in chapters:
    if not (root / chapter).is_file():
        errors.append(f'Missing chapter: {chapter}')
for path in root.rglob('*.qmd'):
    if any(part.startswith('.') or part == '_book' for part in path.relative_to(root).parts):
        continue
    if path.relative_to(root).as_posix() not in chapters:
        errors.append(f'Unlisted chapter: {path.relative_to(root)}')
    data = path.read_text(encoding='utf-8')
    for link in re.findall(r'\]\(([^)]+\.qmd)(?:#[^)]*)?\)', data):
        if '://' not in link and not (path.parent / link).is_file():
            errors.append(f'Broken link: {path.relative_to(root)} -> {link}')
if not chapters:
    errors.append('No chapters found')
print('\n'.join(errors) if errors else f'OK: {len(chapters)} chapter references and local QMD links')
sys.exit(bool(errors))
