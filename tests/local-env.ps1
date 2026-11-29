$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
$raw = npx.cmd --yes supabase@3.4.0 status --output-format json | Out-String
if ($LASTEXITCODE -ne 0) { throw 'Inicia Supabase local con Docker Desktop.' }
$localConfig = $raw | ConvertFrom-Json
if (([uri]$localConfig.API_URL).Host -ne '127.0.0.1') { throw 'Esta suite requiere Supabase local.' }
$env:RENTA_QA_SUPABASE_URL = $localConfig.API_URL
$env:RENTA_QA_SUPABASE_PUBLIC = $localConfig.PUBLISHABLE_KEY
$env:RENTA_QA_SUPABASE_ADMIN = $localConfig.SERVICE_ROLE_KEY
$env:RENTA_QA_MAILPIT = $localConfig.MAILPIT_URL
$env:VITE_SUPABASE_URL = $localConfig.API_URL
$env:VITE_SUPABASE_PUBLISHABLE_KEY = $localConfig.PUBLISHABLE_KEY
