$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')

foreach ($script in @('rental.sql', 'operations.sql')) {
    Write-Output "Ejecutando $script"
    Get-Content -Raw -Encoding utf8 -LiteralPath "supabase/tests/$script" |
        docker exec -i supabase_db_rentaautos psql -X -U postgres -d postgres -v ON_ERROR_STOP=1 -c 'SET plpgsql.check_asserts = on;' -f -
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}
