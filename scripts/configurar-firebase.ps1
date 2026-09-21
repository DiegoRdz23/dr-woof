<#
    Configura las credenciales de Firebase en los archivos .env locales.

    POR QUE EXISTE: la llave privada de la cuenta de servicio no debe pasar
    por ningun chat, ni por el del equipo ni por el de un asistente. Este
    script la lee directamente del JSON que descargaste y la escribe en el
    .env, sin imprimirla nunca en pantalla.

    USO (PowerShell, desde la carpeta del repositorio):

        .\scripts\configurar-firebase.ps1

    Busca solo el JSON en tu carpeta de Descargas. Si lo guardaste en otro
    lado, pasa la ruta:

        .\scripts\configurar-firebase.ps1 -RutaJson "C:\ruta\al\archivo.json"

    IMPORTANTE: borra el JSON de Descargas cuando termines. Ese archivo da
    acceso completo a tu proyecto de Firebase.
#>

param(
    [string]$RutaJson
)

$ErrorActionPreference = 'Stop'

# --- 1. Localizar el JSON de la cuenta de servicio -------------------------

if (-not $RutaJson) {
    $candidatos = Get-ChildItem "$HOME\Downloads" -Filter "*firebase-adminsdk*.json" -ErrorAction SilentlyContinue |
                  Sort-Object LastWriteTime -Descending

    if (-not $candidatos) {
        Write-Host "No encontre ningun archivo *firebase-adminsdk*.json en Descargas." -ForegroundColor Red
        Write-Host "Descargalo desde: Configuracion del proyecto > Cuentas de servicio > Generar nueva clave privada"
        Write-Host "O pasa la ruta con:  .\scripts\configurar-firebase.ps1 -RutaJson `"C:\ruta\archivo.json`""
        exit 1
    }

    $RutaJson = $candidatos[0].FullName
    Write-Host "Usando: $($candidatos[0].Name)" -ForegroundColor Cyan
}

if (-not (Test-Path $RutaJson)) {
    Write-Host "No existe el archivo: $RutaJson" -ForegroundColor Red
    exit 1
}

# --- 2. Leer los tres campos que necesitamos ------------------------------

$llave = Get-Content $RutaJson -Raw | ConvertFrom-Json

foreach ($campo in @('project_id', 'client_email', 'private_key')) {
    if (-not $llave.$campo) {
        Write-Host "El JSON no tiene el campo '$campo'. Verifica que sea la llave de cuenta de servicio." -ForegroundColor Red
        exit 1
    }
}

# Los saltos de linea reales se escapan como \n para que quepan en una sola
# linea del .env. config/firebase.js los devuelve a la normal al leerlos.
$privateKeyEscapada = $llave.private_key -replace "`r`n", '\n' -replace "`n", '\n'

# --- 3. Escribir en el .env de cada worktree ------------------------------

$destinos = @(
    "$HOME\dr-woof\backend\.env",
    "$HOME\dr-woof-backend\backend\.env"
) | Where-Object { Test-Path (Split-Path $_ -Parent) }

foreach ($destino in $destinos) {

    if (-not (Test-Path $destino)) {
        $ejemplo = Join-Path (Split-Path $destino -Parent) '.env.example'
        if (Test-Path $ejemplo) { Copy-Item $ejemplo $destino }
        else { New-Item -ItemType File -Path $destino | Out-Null }
    }

    $lineas = @(Get-Content $destino -ErrorAction SilentlyContinue)

    # Reemplaza la variable si ya existe; si no, la agrega al final.
    function Establecer([string[]]$texto, [string]$clave, [string]$valor) {
        $nueva = "$clave=$valor"
        $encontrada = $false
        $salida = $texto | ForEach-Object {
            if ($_ -match "^\s*$([regex]::Escape($clave))\s*=") { $script:encontrada = $true; $nueva }
            else { $_ }
        }
        if ($salida -notcontains $nueva) { $salida = @($salida) + $nueva }
        return $salida
    }

    $lineas = Establecer $lineas 'FIREBASE_PROJECT_ID'  $llave.project_id
    $lineas = Establecer $lineas 'FIREBASE_CLIENT_EMAIL' $llave.client_email
    $lineas = Establecer $lineas 'FIREBASE_PRIVATE_KEY'  "`"$privateKeyEscapada`""

    Set-Content -Path $destino -Value $lineas -Encoding utf8

    Write-Host "  Configurado: $destino" -ForegroundColor Green
}

# --- 4. Confirmar sin revelar nada ----------------------------------------

Write-Host ""
Write-Host "Listo." -ForegroundColor Green
Write-Host "  Proyecto:  $($llave.project_id)"
Write-Host "  Cuenta:    $($llave.client_email)"
Write-Host "  Llave:     configurada ($($llave.private_key.Length) caracteres, no se muestra)"
Write-Host ""
Write-Host "AHORA BORRA EL JSON DE DESCARGAS:" -ForegroundColor Yellow
Write-Host "  Remove-Item `"$RutaJson`""
Write-Host ""
Write-Host "Ese archivo da acceso completo a tu proyecto de Firebase. Ya no lo necesitas."
