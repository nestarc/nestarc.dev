#!/usr/bin/env bash
# Verify one public download or the extracted guide in a disposable database.
set -euo pipefail
umask 077
root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"
example="${1:-}"
image=postgres:16-alpine
case "$example" in
  api-keys) db=api_keys_demo; image=postgres:15-alpine ;;
  audit-log) db=audit_test ;;
  soft-delete) db=soft_delete ;;
  guide) db=postgres ;;
  actions) db=actions_demo ;;
  *) echo 'Expected api-keys, audit-log, soft-delete, guide or actions' >&2; exit 2 ;;
esac

scratch="$(mktemp -d "${TMPDIR:-/tmp}/nestarc-example.XXXXXXXX")"
container=''
native=''
cleanup() {
  if [[ -n "$container" ]]; then docker rm -f "$container" >/dev/null 2>&1 || true; fi
  if [[ -n "$native" ]]; then pg_ctl -D "$scratch/data" -m fast -w stop; fi
  rm -rf -- "$scratch"
}
trap cleanup EXIT
trap 'exit 1' INT TERM
random_secret() { node -e 'process.stdout.write(require("node:crypto").randomBytes(32).toString("hex"))'; }
export CHECKPOINT_DISABLE=1
version=''
if [[ "$example" != guide ]]; then
  version="$(node -p 'require("./data/package-catalog.mjs").getPackage(process.argv[1]).version' "$example")"
fi
case "$example" in
  api-keys|audit-log|soft-delete)
    dir="$example-quick-start"
    if [[ "$example" == soft-delete ]]; then
      dir=examples/trash-bin
      npm run adoption:check
    else
      python3 "scripts/$example-example/package.py" --check
    fi
    unzip -q "public/examples/$example-$version.zip" -d "$scratch"
    cd "$scratch/$dir"
    npm ci --strict-peer-deps --ignore-scripts --no-fund --no-audit
    node -e 'const [pkg,version] = process.argv.slice(1)
      require("node:assert/strict").equal(require("./node_modules/@nestarc/"+pkg+"/package.json").version, version)' "$example" "$version"
    ;;
  actions)
    commit="$(node -p 'require("./api/actions/.generated.json").commit')"
    git -c advice.detachedHead=false clone -q --depth 1 --single-branch --branch "v$version" \
      https://github.com/nestarc/actions.git "$scratch/actions"
    [[ "$(git -C "$scratch/actions" rev-parse HEAD)" == "$commit" ]]
    cp "public/examples/actions-role-change-$version.cjs" "$scratch/actions/test/postgres/role-change-lab.test.cjs"
    cd "$scratch/actions"
    node --check test/postgres/role-change-lab.test.cjs
    npm ci --strict-peer-deps --ignore-scripts --no-fund --no-audit
    npm run example
    ;;
esac

password="$(random_secret)"
if [[ "${EXAMPLE_POSTGRES:-docker}" == native ]]; then
  # Use a new local cluster. Never reuse PGDATA, PGHOST or a caller's database URL.
  port="$(python3 -c 'import socket; s = socket.socket(); s.bind(("127.0.0.1", 0)); print(s.getsockname()[1])')"
  printf '%s\n' "$password" > "$scratch/password"
  initdb -U demo --pwfile="$scratch/password" --auth=scram-sha-256 --no-locale -E UTF8 -D "$scratch/data" > "$scratch/init.log"
  pg_ctl -D "$scratch/data" -o "-k '' -h 127.0.0.1 -p $port" -l "$scratch/postgres.log" -w start
  native=1
  if [[ "$db" != postgres ]]; then
    PGPASSWORD="$password" createdb -h 127.0.0.1 -p "$port" -U demo "$db"
  fi
else
  container="$(POSTGRES_PASSWORD="$password" docker run -d -e POSTGRES_USER=demo -e POSTGRES_PASSWORD -e POSTGRES_DB="$db" \
    -p 127.0.0.1::5432 --tmpfs /var/lib/postgresql/data "$image")"
  for attempt in $(seq 1 30); do
    if docker exec "$container" pg_isready -h 127.0.0.1 -U demo -d "$db" >/dev/null; then break; fi
    sleep 1
  done
  docker exec "$container" pg_isready -h 127.0.0.1 -U demo -d "$db"
  port="$(docker port "$container" 5432/tcp | sed 's/.*://')"
fi
url="postgresql://demo:$password@127.0.0.1:$port/$db"
case "$example" in
  api-keys)
    export DATABASE_URL="$url?schema=public"
    API_KEY_PEPPER="$(random_secret)"
    DEMO_ADMIN_TOKEN_A="$(random_secret)"
    DEMO_ADMIN_TOKEN_B="$(random_secret)"
    export API_KEY_PEPPER DEMO_ADMIN_TOKEN_A DEMO_ADMIN_TOKEN_B
    npm run db:setup
    npm run smoke
    ;;
  audit-log)
    schema="$(random_secret)"
    export DATABASE_URL="$url?schema=audit_docs_${schema:0:32}"
    for task in check:routes db:setup smoke:manual smoke smoke:policies smoke:quality; do npm run "$task"; done
    ;;
  soft-delete) DATABASE_URL="$url" npm test ;;
  guide) GUIDE_POSTGRES_URL="$url" npm run guide:check -- --postgres ;;
  actions) ACTIONS_TEST_DATABASE_URL="$url" npm run test:postgres ;;
esac
echo "Verified $example${version:+ $version} on $(node --version)"
