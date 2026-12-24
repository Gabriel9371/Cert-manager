$ErrorActionPreference = 'Stop'

$root = $PSScriptRoot
$backendDirectory = Join-Path $root 'backend'
$frontendDirectory = Join-Path $root 'frontend'
$logDirectory = Join-Path $env:LOCALAPPDATA 'CertManager\run-logs'
$backendUrl = 'http://localhost:8080/certificates'
$frontendUrl = 'http://localhost:5173/'

New-Item -ItemType Directory -Path $logDirectory -Force | Out-Null

function Test-Endpoint {
    param([string]$Url)

    try {
        Invoke-WebRequest -Uri $Url -TimeoutSec 3 -UseBasicParsing | Out-Null
        return $true
    } catch {
        return $false
    }
}

function Test-ListeningPort {
    param([int]$Port)

    return [bool](Get-NetTCPConnection -State Listen -LocalPort $Port -ErrorAction SilentlyContinue)
}

function Wait-ForEndpoint {
    param(
        [string]$Url,
        [int]$Attempts = 45
    )

    for ($attempt = 0; $attempt -lt $Attempts; $attempt++) {
        if (Test-Endpoint -Url $Url) {
            return $true
        }

        Start-Sleep -Seconds 2
    }

    return $false
}

function Start-LocalService {
    param(
        [string]$Name,
        [string]$Url,
        [int]$Port,
        [string]$WorkingDirectory,
        [string]$Executable,
        [string]$Arguments,
        [string]$OutputLog,
        [string]$ErrorLog
    )

    if (Test-Endpoint -Url $Url) {
        Write-Host "$Name ja esta ativo."
        return
    }

    if (Test-ListeningPort -Port $Port) {
        throw "A porta $Port esta ocupada por outro processo; nao iniciei uma segunda instancia."
    }

    $commandLine = "/c call `"$Executable`" $Arguments"
    Start-Process `
        -FilePath $env:ComSpec `
        -ArgumentList $commandLine `
        -WorkingDirectory $WorkingDirectory `
        -WindowStyle Hidden `
        -RedirectStandardOutput $OutputLog `
        -RedirectStandardError $ErrorLog | Out-Null

    if (-not (Wait-ForEndpoint -Url $Url)) {
        $details = @()
        foreach ($log in @($ErrorLog, $OutputLog)) {
            if (Test-Path $log) {
                $details += Get-Content $log -Tail 25
            }
        }

        if ($details.Count -gt 0) {
            Write-Host ($details -join [Environment]::NewLine)
        }
        throw "Nao foi possivel iniciar $Name. Consulte os logs em $logDirectory."
    }

    Write-Host "$Name iniciado."
}

try {
    if (-not (Get-Command java.exe -ErrorAction SilentlyContinue)) {
        throw 'Java nao encontrado. Instale o Java e tente novamente.'
    }
    if (-not (Test-Path (Join-Path $frontendDirectory 'node_modules\vite\bin\vite.js'))) {
        throw 'Dependencias do frontend ausentes. Execute npm install em frontend antes de usar este inicializador.'
    }
    if (-not (Test-NetConnection -ComputerName localhost -Port 3306 -InformationLevel Quiet -WarningAction SilentlyContinue)) {
        throw 'MariaDB/MySQL nao esta acessivel na porta 3306. Inicie o servidor do banco (nao apenas o HeidiSQL) e tente novamente.'
    }

    $mavenWrapper = Join-Path $backendDirectory 'mvnw.cmd'
    $npm = (Get-Command npm.cmd -ErrorAction Stop).Source
    $env:SERVER_ADDRESS = '127.0.0.1'

    Start-LocalService `
        -Name 'Backend' `
        -Url $backendUrl `
        -Port 8080 `
        -WorkingDirectory $backendDirectory `
        -Executable $mavenWrapper `
        -Arguments 'spring-boot:run' `
        -OutputLog (Join-Path $logDirectory 'backend.log') `
        -ErrorLog (Join-Path $logDirectory 'backend-error.log')

    Start-LocalService `
        -Name 'Frontend' `
        -Url $frontendUrl `
        -Port 5173 `
        -WorkingDirectory $frontendDirectory `
        -Executable $npm `
        -Arguments 'run dev -- --host 127.0.0.1' `
        -OutputLog (Join-Path $logDirectory 'frontend.log') `
        -ErrorLog (Join-Path $logDirectory 'frontend-error.log')

    Start-Process $frontendUrl
    Write-Host "CertManager aberto em $frontendUrl"
    Write-Host "Logs tecnicos de inicializacao: $logDirectory"
} catch {
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
}
