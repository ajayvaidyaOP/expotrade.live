# ExpoTrade Live local development setup (Windows PowerShell)
# This is a developer convenience script, not a production deployment tool.
$ErrorActionPreference = "Stop"

Write-Host "=== ExpoTrade Live local setup ===" -ForegroundColor Cyan

foreach ($cmd in @('java','node','npm')) {
  if (!(Get-Command $cmd -ErrorAction SilentlyContinue)) {
    throw "$cmd is required. Install the supported JDK 21 / Node.js 22 toolchain first."
  }
}

$javaVersion = (& java -version 2>&1 | Select-String 'version').ToString()
Write-Host "Detected Java: $javaVersion"
Write-Host "Configure a local MySQL 8 schema and dedicated user named expotrade_live before starting the backend."
Write-Host "Never point this app at the existing expotrade database or import the bundled SQL backup."

Push-Location backend
try {
  if (!(Test-Path ".env")) {
    Copy-Item ".env.example" ".env"
    Write-Warning "Created backend/.env from the safe template. Fill DB_PASSWORD and generate JWT_SECRET locally before bootRun."
  }
  Write-Host "Backend ready. Use ./gradlew bootRun after configuring local environment variables." -ForegroundColor Green
} finally { Pop-Location }

Push-Location frontend
try {
  npm ci
  Write-Host "Frontend ready. Run npm run dev to start Vite." -ForegroundColor Green
} finally { Pop-Location }

Write-Host "=== Setup complete; no services or databases were modified ===" -ForegroundColor Green
