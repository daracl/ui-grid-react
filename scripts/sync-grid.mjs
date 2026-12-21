// ui-grid 를 빌드하고 배포 대상(files: dist, style)과 package.json 을 ui-grid-react 의 node_modules 에 복사한다.
// 형제 폴더를 연결(심볼릭 링크)하지 않고 배포본과 같은 내용만 반영하기 위한 스크립트.
//
// 사용: pnpm run sync:grid                 (빌드 + 복사)
//       pnpm run sync:grid --skip-build    (이미 빌드된 dist 를 그대로 복사)
// 복원: pnpm install --force               (잠금 파일의 공개 버전으로 되돌린다)
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, readFileSync, realpathSync, rmSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const gridDir = resolve(root, '../ui-grid');
const linkPath = join(root, 'node_modules', '@daracl', 'grid');
const skipBuild = process.argv.includes('--skip-build');

function fail(message) {
  console.error(message);
  process.exit(1);
}

if (!existsSync(join(gridDir, 'package.json'))) fail(`ui-grid 를 찾을 수 없습니다: ${gridDir}`);
if (!existsSync(linkPath)) fail('@daracl/grid 가 설치되어 있지 않습니다. 먼저 pnpm install 을 실행하세요.');

// pnpm 은 node_modules/@daracl/grid 를 node_modules/.pnpm 안의 실제 폴더로 연결한다.
// 복사 대상이 이 저장소의 node_modules 안인지 확인한다(형제 저장소로 연결돼 있으면 원본을 지우게 된다).
const target = realpathSync(linkPath);
const modulesRoot = realpathSync(join(root, 'node_modules'));
if (!target.startsWith(modulesRoot + sep)) fail(`@daracl/grid 가 이 저장소의 node_modules 밖을 가리킵니다: ${target}`);

if (!skipBuild) {
  console.log('\n> [ui-grid] pnpm run build');
  const r = spawnSync('pnpm run build', { cwd: gridDir, stdio: 'inherit', shell: true });
  if (r.status !== 0) fail('\n실패: pnpm run build');
}

const gridPkg = JSON.parse(readFileSync(join(gridDir, 'package.json'), 'utf8'));
const installedPkg = JSON.parse(readFileSync(join(target, 'package.json'), 'utf8'));
const entries = [...(gridPkg.files ?? []), 'package.json'];
for (const entry of entries) {
  const from = join(gridDir, entry);
  if (!existsSync(from)) fail(`ui-grid 에 ${entry} 가 없습니다. 먼저 빌드하세요.`);
  // pnpm 은 저장소(store)의 파일을 하드 링크로 쓰므로 덮어쓰지 않고 지운 뒤 새로 복사한다(store 원본 보호).
  rmSync(join(target, entry), { recursive: true, force: true });
  cpSync(from, join(target, entry), { recursive: true });
}

// 의존성은 다시 설치하지 않는다. 코어의 의존성 선언이 달라졌으면 알려 준다.
for (const key of ['dependencies', 'peerDependencies']) {
  if (JSON.stringify(gridPkg[key] ?? {}) !== JSON.stringify(installedPkg[key] ?? {})) {
    console.warn(`\n주의: ui-grid 의 ${key} 가 설치된 버전(${installedPkg.version})과 다릅니다. 필요한 패키지는 따로 설치해야 합니다.`);
  }
}
console.log(`\n@daracl/grid ${gridPkg.version} 의 ${entries.join(', ')} 이 node_modules 에 반영되었습니다.`);
