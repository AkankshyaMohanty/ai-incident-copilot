# SignalPilot v0.2.1 — Build Fix

Fixes the TypeScript production-build errors in `src/lib/analyzer.ts` introduced by healthy-vs-incident baseline comparison.

## Root cause

The previous implementation used `map()` callbacks that could return `undefined`, followed by custom type predicates. TypeScript inferred object properties such as `service: string | undefined` as required, which was incompatible with interfaces where those properties are optional.

## Fix

Both baseline comparison sections now use typed `flatMap()` and return either `[]` or `[result]`. Optional properties are assigned only when defined. This removes `(T | undefined)[]` entirely.

## Validation

The affected analyzer and types pass strict TypeScript checking.
