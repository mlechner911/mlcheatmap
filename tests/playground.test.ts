/**
 * The examples of the online playground. It loads them from the published package without a
 * check of its own, so a broken example has to fail here.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

type Example = { id: string; title: string; file: string };
type Manifest = { version: string; imports: Record<string, string>; examples: Example[] };

const root = resolve('playground');
const manifest = JSON.parse(readFileSync(resolve(root, 'playground.json'), 'utf8')) as Manifest;

describe('playground manifest', () => {
  it('names the version of the package', () => {
    const { version } = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string };
    expect(manifest.version).toBe(version);
  });

  it('lists every example file exactly once', () => {
    const files = readdirSync(resolve(root, 'examples')).map((name) => `examples/${name}`);
    expect(manifest.examples.map((example) => example.file).sort()).toEqual(files.sort());
    expect(new Set(manifest.examples.map((example) => example.id)).size).toBe(files.length);
  });

  it.each(manifest.examples)('$id only imports this library', ({ file }) => {
    const code = readFileSync(resolve(root, file), 'utf8');
    const sources = [...code.matchAll(/from\s+["']([^"']+)["']/g)].map(([, source]) => source);
    expect(sources.length).toBeGreaterThan(0);
    for (const source of sources) expect(Object.keys(manifest.imports)).toContain(source);
  });
});
