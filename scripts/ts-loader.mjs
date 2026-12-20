import ts from 'typescript'
import { readFile } from 'node:fs/promises'
// Test-only loader: reuse the installed TypeScript compiler; no extra test runtime dependency.
export async function resolve(specifier, context, nextResolve) {
  try { return await nextResolve(specifier, context) }
  catch (error) {
    if (specifier.startsWith('.') && !/\.[a-z]+$/i.test(specifier)) return nextResolve(`${specifier}.ts`,context)
    throw error
  }
}
export async function load(url,context,nextLoad) {
  if (!url.endsWith('.ts')) return nextLoad(url,context)
  const source=await readFile(new URL(url),'utf8')
  return { format: 'module', shortCircuit: true, source: ts.transpileModule(source,{ compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2023 } }).outputText }
}
