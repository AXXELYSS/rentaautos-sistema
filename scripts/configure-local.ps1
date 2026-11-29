$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')

npx.cmd --yes supabase@3.4.0 start --log-level warn | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'Supabase local no pudo iniciarse. Comprueba Docker Desktop.' }

if (Test-Path -LiteralPath .env.local) {
    Write-Output 'Supabase local esta activo. Se conserva la configuracion de .env.local.'
    exit 0
}

$raw = npx.cmd --yes supabase@3.4.0 status --output-format json | Out-String
if ($LASTEXITCODE -ne 0) { throw 'No se pudo consultar la configuracion local.' }
$config = $raw | ConvertFrom-Json
if (([uri]$config.API_URL).Host -ne '127.0.0.1' -or !$config.PUBLISHABLE_KEY) {
    throw 'Supabase no devolvio una URL local y una clave publica.'
}
@(
    "VITE_SUPABASE_URL=$($config.API_URL)"
    "VITE_SUPABASE_PUBLISHABLE_KEY=$($config.PUBLISHABLE_KEY)"
) | Set-Content -Encoding ascii -LiteralPath .env.local
Write-Output 'Supabase local esta activo y .env.local esta configurado. Ejecuta npm.cmd run dev.'
