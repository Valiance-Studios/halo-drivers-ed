/**
 * Fails a deploy that would upload a site without its index.html.
 *
 * Usage: node scripts/check-hosting-files.ts
 *
 * It lists the files with firebase-tools' own lister, using the `public` directory and `ignore`
 * patterns in firebase.json, so it sees what `firebase deploy` would upload rather than what is on
 * disk. An npm override once gave that lister's `glob` a `minimatch` it could not use: it found no
 * files, and the deploy succeeded with an empty site that served Firebase's 404 page. It runs from
 * `hosting.predeploy` in firebase.json, after the build.
 */
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

interface HostingConfig {
  public: string;
  ignore?: string[];
}

type ListFiles = (cwd: string, ignore?: string[]) => string[];

const ROOT_DIR = fileURLToPath(new URL('..', import.meta.url));

// firebase-tools ships no types for its internal modules, so the signature is declared here.
const {listFiles} = createRequire(import.meta.url)('firebase-tools/lib/listFiles.js') as {listFiles: ListFiles};

/** The files a Hosting deploy of `publicDir` would upload, as firebase-tools lists them. */
export function listHostingFiles(publicDir: string, ignore: string[] = []): string[] {
  return listFiles(publicDir, ignore);
}

/** What is wrong with the files a deploy would upload, if anything. */
export function findHostingProblems(files: string[], publicDir: string): string[] {
  if (files.length === 0) {
    return [
      `firebase-tools finds no files in ${publicDir}. Check that the build wrote there, and that an npm override has not broken firebase-tools' glob or minimatch.`,
    ];
  }

  if (!files.includes('index.html')) {
    return [`firebase-tools finds ${files.length} files in ${publicDir}, but no index.html.`];
  }

  return [];
}

if (import.meta.main) {
  const config = JSON.parse(readFileSync(`${ROOT_DIR}/firebase.json`, 'utf8')) as {hosting: HostingConfig};
  const {public: publicDir, ignore} = config.hosting;
  const files = listHostingFiles(`${ROOT_DIR}/${publicDir}`, ignore);
  const problems = findHostingProblems(files, publicDir);

  if (problems.length > 0) {
    console.error(`Refusing to deploy:\n${problems.map((problem) => `- ${problem}`).join('\n')}`);
    process.exit(1);
  }

  console.log(`Deploying ${files.length} files from ${publicDir}.`);
}
