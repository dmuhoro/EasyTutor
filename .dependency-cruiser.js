module.exports = {
  forbidden: [
    {
      name: 'no-circular',
      severity: 'error',
      from: {},
      to: {
        circular: true
      }
    },
    {
      name: 'no-orphans',
      severity: 'warn',
      from: {
        orphan: true
      },
      to: {}
    }
  ],
  options: {
    doNotFollow: {
      path: 'node_modules'
    },
    tsConfig: {
      fileName: './tsconfig.json'
    },
    // Cruise type-only imports too. Without this, a module reachable only
    // through `import type` is reported as an orphan even though the compiler
    // treats it as a real dependency. This strengthens the graph, not weakens it.
    tsPreCompilationDeps: true
  }
};
