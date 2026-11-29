$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'local-env.ps1')
node tests/load/run.mjs
exit $LASTEXITCODE
