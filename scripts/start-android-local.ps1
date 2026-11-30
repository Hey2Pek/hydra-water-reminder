param([switch]$RegenerateNative)

$ErrorActionPreference = 'Stop'
$hydraProjectRoot = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
Set-Location -LiteralPath $hydraProjectRoot

# The machine's other Node installation (22.12) is below SDK 57's minimum.
$hydraNode = 'C:\Users\emirh\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe'
if (-not (Test-Path -LiteralPath $hydraNode)) {
  $hydraNode = (Get-Command node -ErrorAction Stop).Source
}
$hydraNodeDirectory = Split-Path -Parent $hydraNode
$env:Path = "$hydraNodeDirectory;$env:Path"
& $hydraNode -e "const [major,minor]=process.versions.node.split('.').map(Number); if(!((major===22&&minor>=13)||(major===24&&minor>=3)||major>=25)){console.error('Use Node 22.13+ or Node 24.3+ for SDK 57.'); process.exit(1)}"
if ($LASTEXITCODE -ne 0) { throw 'A supported Node.js version is required.' }

$hydraJava = 'C:\Program Files\Android\Android Studio\jbr'
$hydraSdk = 'C:\Users\emirh\AppData\Local\Android\Sdk'
if (-not (Test-Path -LiteralPath (Join-Path $hydraJava 'bin\java.exe'))) {
  throw 'Android Studio JBR was not found. Set up Android Studio first.'
}
if (-not (Test-Path -LiteralPath (Join-Path $hydraSdk 'platform-tools\adb.exe'))) {
  throw 'Android SDK platform-tools were not found. Install them in Android Studio.'
}
$env:JAVA_HOME = $hydraJava
$env:ANDROID_HOME = $hydraSdk
$env:Path = "$hydraJava\bin;$hydraSdk\platform-tools;$env:Path"
$hydraExpoCli = Join-Path $hydraProjectRoot 'node_modules\expo\bin\cli'
if (-not (Test-Path -LiteralPath $hydraExpoCli)) { throw 'Project dependencies are missing.' }

if ($RegenerateNative) {
  $hydraAndroid = [IO.Path]::GetFullPath((Join-Path $hydraProjectRoot 'android'))
  $hydraParent = Split-Path -Parent $hydraProjectRoot
  $hydraBackup = [IO.Path]::GetFullPath((Join-Path $hydraParent (
    'hydra-android-backup-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '-' + [Guid]::NewGuid().ToString('N').Substring(0, 8))))
  # Validate exact targets before moving the old generated directory. The backup
  # is outside the Git/EAS project and nothing is recursively deleted.
  if ((Split-Path -Parent $hydraAndroid) -ne $hydraProjectRoot -or
      (Split-Path -Leaf $hydraAndroid) -ne 'android' -or
      (Split-Path -Parent $hydraBackup) -ne $hydraParent -or
      (Test-Path -LiteralPath $hydraBackup)) { throw 'Unsafe native backup path.' }
  if (Test-Path -LiteralPath $hydraAndroid) {
    Move-Item -LiteralPath $hydraAndroid -Destination $hydraBackup
    Write-Host "Previous Android project preserved at: $hydraBackup"
  }
  & $hydraNode $hydraExpoCli prebuild --platform android --no-install
  if ($LASTEXITCODE -ne 0) { throw 'Android native generation failed; the previous folder is kept in the backup.' }
}

# Open the Android Studio virtual device before running this script.
# Expo prompts for the device, builds locally, installs, and starts Metro.
& $hydraNode $hydraExpoCli run:android --device
if ($LASTEXITCODE -ne 0) { throw 'Android launch failed. Read the preceding Gradle/Expo error.' }
