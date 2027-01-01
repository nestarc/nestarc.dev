"""Audit locked dependencies and resolve current package and guide installations."""
import json
from pathlib import Path
import subprocess
import tempfile
from zipfile import ZipFile

root = Path(__file__).resolve().parents[1]
packages = subprocess.check_output(['node', 'scripts/list-api-packages.mjs'], cwd=root, text=True)
versions = {row[1]: row[2] for row in (line.split('\t') for line in packages.splitlines())}
failures = []


def audit(name, directory):
    result = subprocess.run(['npm', 'audit', '--json', '--audit-level=high', '--include=dev'],
                            cwd=directory, capture_output=True, text=True)
    report = json.loads(result.stdout)
    counts = report.get('metadata', {}).get('vulnerabilities')
    if not counts:
        raise RuntimeError(f'No npm audit report for {name} (exit {result.returncode})')
    print(name, json.dumps(counts), flush=True)
    if result.returncode or counts['high'] or counts['critical']:
        failures.append(name)
        for package, finding in report['vulnerabilities'].items():
            if finding['severity'] in ('high', 'critical'):
                print(f"  {finding['severity']} {package} {finding['range']}")


audit('site', root)
audit('multi-tenant guide', root / 'scripts/guide-example')
for slug in ('api-keys', 'audit-log', 'soft-delete'):
    if slug != 'soft-delete':
        subprocess.run(['python3', f'scripts/{slug}-example/package.py', '--check'], cwd=root, check=True)
    version = versions[slug]
    prefix = 'examples/trash-bin' if slug == 'soft-delete' else f'{slug}-quick-start'
    download = root / 'public/examples' / f'{slug}-{version}.zip'
    with tempfile.TemporaryDirectory() as directory, ZipFile(download) as archive:
        for filename in ('package.json', 'package-lock.json'):
            entry = f'{prefix}/{filename}'
            if archive.namelist().count(entry) != 1:
                raise RuntimeError(f'Expected one {entry} in {download.name}')
            (Path(directory) / filename).write_bytes(archive.read(entry))
        manifest = json.loads((Path(directory) / 'package.json').read_bytes())
        lock = json.loads((Path(directory) / 'package-lock.json').read_bytes())
        name = f'@nestarc/{slug}'
        if (manifest['dependencies'][name] != version
                or lock['packages']['node_modules/' + name]['version'] != version):
            raise RuntimeError(f'{download.name} does not pin {name}@{version}')
        audit(download.name, directory)

guides = json.loads(subprocess.check_output(['node', 'scripts/guide-example/installs.mjs'], cwd=root))
groups = {}
for name, manifest in guides.items():
    groups.setdefault(json.dumps(manifest, sort_keys=True), []).append(name)
for manifest, names in groups.items():
    with tempfile.TemporaryDirectory() as directory:
        (Path(directory) / 'package.json').write_text(manifest)
        subprocess.run(['npm', 'install', '--package-lock-only', '--ignore-scripts', '--strict-peer-deps', '--engine-strict',
                        '--no-audit', '--no-fund'], cwd=directory, check=True, stdout=subprocess.DEVNULL)
        audit(', '.join(names), directory)

if failures:
    raise SystemExit('Review new high or critical findings in ' + ', '.join(failures))
