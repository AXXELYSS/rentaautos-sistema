$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'local-env.ps1')
$env:NODE_NO_WARNINGS = '1'
npm.cmd run build
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npx.cmd playwright test --config playwright.office.config.ts @args
exit $LASTEXITCODE
