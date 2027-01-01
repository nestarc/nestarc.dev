#!/usr/bin/env python3
"""Build or check the downloadable quick start from maintained sources."""
import argparse
import io
import json
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--check', action='store_true', help='Fail if the archive differs from source.')
args = parser.parse_args()
root = Path(__file__).resolve().parents[2]
source = root / 'examples/audit-log-quick-start'
version = '0.9.1'
destination = root / f'public/examples/audit-log-{version}.zip'
skip_dirs = {'node_modules', 'generated', 'dist', 'dist-verification', 'dist-product-quality', '.git'}
skip_files = {'.DS_Store', '.npmrc'}
manifest = json.loads((source / 'package.json').read_text())
lock = json.loads((source / 'package-lock.json').read_text())
package = '@nestarc/audit-log'
artifact = lock['packages'][f'node_modules/{package}']
assert manifest['dependencies'][package] == version
assert lock['packages']['']['dependencies'][package] == version
assert artifact['version'] == version
assert artifact['resolved'] == f'https://registry.npmjs.org/{package}/-/audit-log-{version}.tgz'
assert artifact['integrity'].startswith('sha512-')
buffer = io.BytesIO()
with ZipFile(buffer, 'w', compression=ZIP_DEFLATED, compresslevel=9) as archive:
    for path in sorted(source.rglob('*')):
        relative = path.relative_to(source)
        if path.is_symlink() or (path.name.startswith('.env') and path.name != '.env.example'):
            continue
        if (not path.is_file() or any(part in skip_dirs for part in relative.parts)
                or path.name in skip_files or path.name.endswith(('.log', '.tsbuildinfo'))):
            continue
        info = ZipInfo(f'audit-log-quick-start/{relative.as_posix()}', date_time=(2026, 12, 18, 0, 0, 0))
        info.compress_type = ZIP_DEFLATED
        info.external_attr = 0o100644 << 16
        archive.writestr(info, path.read_bytes())
payload = buffer.getvalue()
if args.check:
    assert destination.is_file() and destination.read_bytes() == payload, 'Archive differs; run package.py.'
    print(f'Quick Start archive matches source and pins registry audit-log {version}.')
else:
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_bytes(payload)
    print(f'{destination.relative_to(root)} ({len(payload):,} bytes)')
