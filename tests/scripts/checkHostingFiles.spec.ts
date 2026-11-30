import {mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {afterAll, beforeAll, describe, expect, it} from 'vite-plus/test';
import {findHostingProblems, listHostingFiles} from '../../scripts/check-hosting-files.ts';

describe('listHostingFiles', () => {
  let dir = '';

  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'hde-hosting-'));
    mkdirSync(join(dir, 'assets'));
    writeFileSync(join(dir, 'index.html'), '');
    writeFileSync(join(dir, 'assets', 'index.js'), '');
    writeFileSync(join(dir, '.hidden'), '');
  });

  afterAll(() => {
    rmSync(dir, {recursive: true, force: true});
  });

  // Catches an npm override that breaks firebase-tools' file lister, which deploys an empty site.
  it("lists a build's files with firebase-tools, minus ignored ones", () => {
    expect(listHostingFiles(dir, ['**/.*']).sort()).toEqual(['assets/index.js', 'index.html']);
  });
});

describe('findHostingProblems', () => {
  it('accepts a build with an index.html', () => {
    expect(findHostingProblems(['index.html', 'assets/index.js'], 'dist')).toEqual([]);
  });

  it('refuses an empty upload', () => {
    expect(findHostingProblems([], 'dist')[0]).toContain('no files');
  });

  it('refuses an upload without index.html', () => {
    expect(findHostingProblems(['favicon.svg'], 'dist')[0]).toContain('no index.html');
  });
});
