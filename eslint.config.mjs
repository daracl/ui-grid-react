// ESLint 설정: 공통 규칙은 @daracl/lint-config 에서 관리한다.
// 코드 포맷도 ESLint(@stylistic) 가 맡는다(Prettier 미사용). 값은 기존 코드에 맞췄다.
import daracl from '@daracl/lint-config/eslint';

export default daracl(
  {
    vue: false,
    html: false,
    autoImport: false,
    ignores: ['example/dist/**', 'coverage/**'],
    browser: ['src/**', 'test/**', 'example/src/**'],
    node: ['*.{js,mjs,cjs,ts,mts,cts}', 'example/vite.config.ts', 'scripts/**', 'test/**'],
    // 2칸, 작은따옴표, 세미콜론
    format: {
      quotes: 'single',
      commaDangle: 'always-multiline',
      arrowParens: true,
      quoteProps: 'as-needed',
    },
  },
  {
    rules: {
      // 작은따옴표가 들어 있는 문자열은 큰따옴표로 쓴다
      '@stylistic/quotes': ['error', 'single', { avoidEscape: true }],
    },
  },
  // TSX 에서 화살표 함수의 제네릭은 JSX 태그와 구분하려고 <T,> 로 쓴다. 이 쉼표를 지우면 구문 오류가 된다
  {
    files: ['**/*.tsx'],
    rules: {
      '@stylistic/comma-dangle': ['error', {
        arrays: 'always-multiline',
        objects: 'always-multiline',
        imports: 'always-multiline',
        exports: 'always-multiline',
        functions: 'always-multiline',
        enums: 'always-multiline',
        tuples: 'always-multiline',
        generics: 'ignore',
      }],
    },
  },
);
