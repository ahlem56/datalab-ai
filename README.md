# DataLab AI

Browser-local no-code machine learning studio. Current scope: Phase 1A diagnostic prototype only.

Use Node.js 24 and npm. In Windows PowerShell, use `npm.cmd` if execution policy blocks `npm.ps1`.

```powershell
npm.cmd ci --cache .npm-cache
npm.cmd run dev
npm.cmd run lint
npm.cmd run build
npm.cmd run test:ml
```

The ML smoke test downloads real pretrained weights and uses the JavaScript CPU backend in Node; application ML runs in the browser. No Python backend or paid services are used.

See [Phase 1A architecture, results, limitations and manual acceptance checklist](docs/phase-01-ml-prototype.md).
