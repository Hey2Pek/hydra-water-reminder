# Starts one paid/quota-using EAS production build and submits that same build to Apple.
# Run this only when you intend to start the build; it is not a local test command.
param([switch]$CheckOnly)
$ErrorActionPreference = 'Stop'
$hydraProjectRoot = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
Set-Location -LiteralPath $hydraProjectRoot

$hydraBundledNode = Join-Path $env:USERPROFILE '.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe'
$hydraNode = if (Test-Path -LiteralPath $hydraBundledNode) {
  $hydraBundledNode
} else {
  (Get-Command node -ErrorAction Stop).Source
}
$env:Path = "$(Split-Path -Parent $hydraNode);$env:Path"

if (-not (Test-Path -LiteralPath (Join-Path $hydraProjectRoot 'node_modules\semver'))) {
  throw 'Project dependencies are missing. Install them with a supported Node.js version first.'
}
& $hydraNode -e "const semver=require('semver'); const required=require('./package.json').engines.node; if(!semver.satisfies(process.versions.node,required)){console.error('Unsupported Node '+process.versions.node+'. Required: '+required);process.exit(1)} console.log('Using Node '+process.versions.node);"
if ($LASTEXITCODE -ne 0) { throw 'Install a supported Node.js version before building.' }

& $hydraNode scripts/sync-widget-core.cjs
if ($LASTEXITCODE -ne 0) { throw 'Widget source synchronization failed.' }
& $hydraNode --test scripts/lockfile-regression.test.cjs
if ($LASTEXITCODE -ne 0) { throw 'Lockfile regression checks failed.' }
& $hydraNode scripts/verify-security-patches.cjs
if ($LASTEXITCODE -ne 0) { throw 'Install-time security patch verification failed.' }
& $hydraNode -e "const app=require('./app.json').expo,pkg=require('./package.json'),eas=require('./eas.json'); if(app.version!==pkg.version||app.ios.appleTeamId!=='3RRH5US4QS'||eas.submit.production.ios.ascAppId!=='6776209975'||!eas.build.production.autoIncrement){throw Error('Release version/team/submission configuration mismatch')} console.log('Prepared Hydra '+app.version+' -> App Store Connect '+eas.submit.production.ios.ascAppId);"
if ($LASTEXITCODE -ne 0) { throw 'Release configuration verification failed.' }
# Invoke the JS entry point explicitly: npx.cmd would otherwise force the old
# node.exe next to the machine-wide npm installation, ignoring the PATH above.
$hydraNpxCommand = (Get-Command npx -ErrorAction Stop).Source
$hydraNpxCli = Join-Path (Split-Path -Parent $hydraNpxCommand) 'node_modules\npm\bin\npx-cli.js'
if (-not (Test-Path -LiteralPath $hydraNpxCli)) {
  throw 'The npm npx entry point was not found. Repair the Node.js/npm installation.'
}

# npm 12 validates optional WASM peers more strictly than npm 11. Check the
# uploaded lockfile for the macOS build target before spending EAS build quota.
& $hydraNode $hydraNpxCli --yes npm@12.2.1 ci --include=dev --dry-run --os=darwin --cpu=arm64 --no-audit --no-fund --loglevel=error
if ($LASTEXITCODE -ne 0) { throw 'macOS npm lockfile validation failed. Fix package-lock.json before starting an EAS build.' }
if ($CheckOnly) {
  Write-Output 'CheckOnly complete. No EAS build or submission started. Apple App Group and WeatherKit signing still require account verification.'
  exit 0
}

& $hydraNode $hydraNpxCli --yes eas-cli@latest build --platform ios --profile production --auto-submit
if ($LASTEXITCODE -ne 0) { throw 'EAS reported an error. Read the preceding output before retrying; do not start a duplicate build.' }
