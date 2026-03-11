[CmdletBinding()]
param(
  [string]$ProjectId = "gen-lang-client-0945033694",
  [string]$Region = "asia-southeast1",
  [string]$Repository = "bikinin-repo",
  [string]$ServiceName = "management-orderin",
  [string]$RuntimeServiceAccountName = "management-orderin-runtime",
  [string]$EnvFile = ".env.deploy",
  [switch]$RequireAuth
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$gcloudCli = Get-Command gcloud.cmd -ErrorAction SilentlyContinue
if ($gcloudCli) {
  $script:GCloudCommand = $gcloudCli.Source
}
elseif (Get-Command gcloud -ErrorAction SilentlyContinue) {
  $script:GCloudCommand = "gcloud"
}
else {
  throw "gcloud CLI is required but not found in PATH."
}

function Invoke-GCloud {
  param(
    [Parameter(Mandatory = $true)]
    [string[]]$Args
  )

  $previousErrorActionPreference = $ErrorActionPreference
  $ErrorActionPreference = "SilentlyContinue"
  try {
    $output = & $script:GCloudCommand @Args 2>&1
    $exitCode = $LASTEXITCODE
  }
  finally {
    $ErrorActionPreference = $previousErrorActionPreference
  }

  $outputLines = @($output | ForEach-Object { "$_" })
  foreach ($line in $outputLines) {
    Write-Host "$line"
  }

  if ($exitCode -ne 0) {
    $detail = ($outputLines | Where-Object { -not [string]::IsNullOrWhiteSpace($_) }) -join "`n"
    if ([string]::IsNullOrWhiteSpace($detail)) {
      throw "gcloud command failed (exit $exitCode): gcloud $($Args -join ' ')"
    }

    throw "gcloud command failed (exit $exitCode): gcloud $($Args -join ' ')`n$detail"
  }
}

function Test-GCloud {
  param(
    [Parameter(Mandatory = $true)]
    [string[]]$Args
  )

  $previousErrorActionPreference = $ErrorActionPreference
  $ErrorActionPreference = "SilentlyContinue"
  try {
    & $script:GCloudCommand @Args 1>$null 2>$null
    $exitCode = $LASTEXITCODE
  }
  finally {
    $ErrorActionPreference = $previousErrorActionPreference
  }

  return ($exitCode -eq 0)
}

function Assert-GCloudAuth {
  $previousErrorActionPreference = $ErrorActionPreference
  $ErrorActionPreference = "SilentlyContinue"
  try {
    & $script:GCloudCommand auth print-access-token 1>$null 2>$null
    $exitCode = $LASTEXITCODE
  }
  finally {
    $ErrorActionPreference = $previousErrorActionPreference
  }

  if ($exitCode -eq 0) {
    return
  }

  $activeAccount = ""
  $previousErrorActionPreference = $ErrorActionPreference
  $ErrorActionPreference = "SilentlyContinue"
  try {
    $activeAccountOutput = & $script:GCloudCommand config get-value account 2>$null
    $activeAccountExitCode = $LASTEXITCODE
  }
  finally {
    $ErrorActionPreference = $previousErrorActionPreference
  }

  if ($activeAccountExitCode -eq 0) {
    $activeAccount = ($activeAccountOutput -join "`n").Trim()
  }

  if ([string]::IsNullOrWhiteSpace($activeAccount) -or $activeAccount -eq "(unset)") {
    throw @"
No active gcloud account is available for deployment.
Run these commands, then retry:
  gcloud auth login
  gcloud config set account <your-account-email>
"@
  }

  throw @"
gcloud could not refresh credentials for account '$activeAccount' during non-interactive deployment.
Run these commands, then retry:
  gcloud auth login $activeAccount
  gcloud config set account $activeAccount
If this runs in CI, use:
  gcloud auth activate-service-account --key-file <path-to-key.json>
"@
}

function Read-DotEnv {
  param(
    [Parameter(Mandatory = $true)]
    [string]$Path
  )

  if (-not (Test-Path $Path)) {
    throw "Env file not found: $Path"
  }

  $values = @{}
  foreach ($rawLine in Get-Content $Path) {
    $line = $rawLine.Trim()
    if (-not $line -or $line.StartsWith("#")) { continue }

    $idx = $line.IndexOf("=")
    if ($idx -lt 1) { continue }

    $key = $line.Substring(0, $idx).Trim()
    $value = $line.Substring($idx + 1).Trim()

    if (
      ($value.StartsWith('"') -and $value.EndsWith('"')) -or
      ($value.StartsWith("'") -and $value.EndsWith("'"))
    ) {
      $value = $value.Substring(1, $value.Length - 2)
    }

    $values[$key] = $value
  }

  return $values
}

function Require-EnvValue {
  param(
    [Parameter(Mandatory = $true)]
    [hashtable]$Map,
    [Parameter(Mandatory = $true)]
    [string]$Key
  )

  if (-not $Map.ContainsKey($Key) -or [string]::IsNullOrWhiteSpace($Map[$Key])) {
    throw "Missing required value in ${EnvFile}: ${Key}"
  }
}

function Test-IsPlaceholderValue {
  param(
    [Parameter(Mandatory = $true)]
    [string]$Value
  )

  if ([string]::IsNullOrWhiteSpace($Value)) {
    return $true
  }

  $normalized = $Value.Trim().ToLowerInvariant()
  return (
    $normalized -match "replace|changeme|example|dummy|sample|your-|test-secret|placeholder"
  )
}

function Assert-CronSharedSecretStrength {
  param(
    [Parameter(Mandatory = $true)]
    [string]$Secret
  )

  if (Test-IsPlaceholderValue -Value $Secret) {
    throw "CRON_SHARED_SECRET still looks like a placeholder. Use a real random value."
  }

  if ($Secret.Length -lt 32) {
    throw "CRON_SHARED_SECRET is too short. Use at least 32 characters."
  }

  if ($Secret -match "\s") {
    throw "CRON_SHARED_SECRET must not contain whitespace."
  }

  $classes = 0
  if ($Secret -match "[a-z]") { $classes += 1 }
  if ($Secret -match "[A-Z]") { $classes += 1 }
  if ($Secret -match "\d") { $classes += 1 }
  if ($Secret -match "[^A-Za-z0-9]") { $classes += 1 }

  if ($classes -lt 3) {
    throw "CRON_SHARED_SECRET is weak. Use random bytes/base64url output, not words/dates."
  }
}

function ConvertFrom-Base64UrlString {
  param(
    [Parameter(Mandatory = $true)]
    [string]$Value
  )

  $base64 = $Value.Replace("-", "+").Replace("_", "/")
  switch ($base64.Length % 4) {
    2 { $base64 += "==" }
    3 { $base64 += "=" }
    1 { throw "Invalid base64url string length." }
  }

  $bytes = [Convert]::FromBase64String($base64)
  return [System.Text.Encoding]::UTF8.GetString($bytes)
}

function Assert-SupabaseServiceRoleKeyFormat {
  param(
    [Parameter(Mandatory = $true)]
    [string]$ServiceRoleKey
  )

  if (Test-IsPlaceholderValue -Value $ServiceRoleKey) {
    throw "SUPABASE_SERVICE_ROLE_KEY still looks like a placeholder."
  }

  if ($ServiceRoleKey.StartsWith("sb_secret_")) {
    if ($ServiceRoleKey.Length -lt 40) {
      throw "SUPABASE_SERVICE_ROLE_KEY appears too short for sb_secret_* format."
    }
    return
  }

  $parts = $ServiceRoleKey.Split(".")
  if ($parts.Length -ne 3) {
    throw "SUPABASE_SERVICE_ROLE_KEY must be a valid Supabase service-role JWT or sb_secret_* key."
  }

  try {
    $payloadJson = ConvertFrom-Base64UrlString -Value $parts[1]
    $payload = $payloadJson | ConvertFrom-Json
  }
  catch {
    throw "SUPABASE_SERVICE_ROLE_KEY JWT payload is invalid."
  }

  $roleProp = $payload.PSObject.Properties["role"]
  $role = if ($roleProp) { [string]$roleProp.Value } else { "" }
  if ($role -ne "service_role") {
    throw "SUPABASE_SERVICE_ROLE_KEY role claim must be service_role. Current role: '$role'."
  }
}

function Upsert-SecretVersion {
  param(
    [Parameter(Mandatory = $true)]
    [string]$SecretName,
    [Parameter(Mandatory = $true)]
    [string]$SecretValue
  )

  if ([string]::IsNullOrWhiteSpace($SecretValue)) {
    return
  }

  if (-not (Test-GCloud -Args @("secrets", "describe", $SecretName, "--project", $ProjectId))) {
    Invoke-GCloud -Args @(
      "secrets", "create", $SecretName,
      "--project", $ProjectId,
      "--replication-policy", "automatic"
    )
  }

  $tmpFile = New-TemporaryFile
  try {
    Set-Content -Path $tmpFile -Value $SecretValue -NoNewline
    Invoke-GCloud -Args @(
      "secrets", "versions", "add", $SecretName,
      "--project", $ProjectId,
      "--data-file", $tmpFile
    )
  }
  finally {
    Remove-Item -Path $tmpFile -Force -ErrorAction SilentlyContinue
  }
}

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$repoRoot = Resolve-Path (Join-Path $scriptDir "..")
Set-Location $repoRoot

$envPath = Resolve-Path $EnvFile -ErrorAction Stop
$envValues = Read-DotEnv -Path $envPath.Path

# Build-time (public) vars
Require-EnvValue -Map $envValues -Key "VITE_MAPTILER_KEY"
Require-EnvValue -Map $envValues -Key "VITE_SUPABASE_URL"
Require-EnvValue -Map $envValues -Key "VITE_SUPABASE_ANON_KEY"

# Runtime secret used by /api-proxy for Gemini calls
Require-EnvValue -Map $envValues -Key "GEMINI_API_KEY"
Require-EnvValue -Map $envValues -Key "SUPABASE_SERVICE_ROLE_KEY"
Require-EnvValue -Map $envValues -Key "CRON_SHARED_SECRET"
Require-EnvValue -Map $envValues -Key "XENDIT_SECRET_KEY"
Require-EnvValue -Map $envValues -Key "JUALIN_FORWARD_SHARED_SECRET"
Assert-SupabaseServiceRoleKeyFormat -ServiceRoleKey $envValues["SUPABASE_SERVICE_ROLE_KEY"]
Assert-CronSharedSecretStrength -Secret $envValues["CRON_SHARED_SECRET"]
Assert-CronSharedSecretStrength -Secret $envValues["JUALIN_FORWARD_SHARED_SECRET"]

if (Test-IsPlaceholderValue -Value $envValues["XENDIT_SECRET_KEY"]) {
  throw "XENDIT_SECRET_KEY still looks like a placeholder."
}

$runtimeSaEmail = "$RuntimeServiceAccountName@$ProjectId.iam.gserviceaccount.com"
$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$image = "$Region-docker.pkg.dev/$ProjectId/$Repository/${ServiceName}:$timestamp"

$viteMaptilerKey = $envValues["VITE_MAPTILER_KEY"]
$viteSupabaseUrl = $envValues["VITE_SUPABASE_URL"]
$viteSupabaseAnonKey = $envValues["VITE_SUPABASE_ANON_KEY"]
$viteApiMode = if ($envValues.ContainsKey("VITE_API_MODE") -and -not [string]::IsNullOrWhiteSpace($envValues["VITE_API_MODE"])) { $envValues["VITE_API_MODE"] } else { "supabase" }
$viteGeminiTextModel = if ($envValues.ContainsKey("VITE_GEMINI_TEXT_MODEL") -and -not [string]::IsNullOrWhiteSpace($envValues["VITE_GEMINI_TEXT_MODEL"])) { $envValues["VITE_GEMINI_TEXT_MODEL"] } else { "gemini-2.5-flash" }
$viteGeminiImageModel = if ($envValues.ContainsKey("VITE_GEMINI_IMAGE_MODEL") -and -not [string]::IsNullOrWhiteSpace($envValues["VITE_GEMINI_IMAGE_MODEL"])) { $envValues["VITE_GEMINI_IMAGE_MODEL"] } else { "imagen-4.0-generate-001" }
$demoOrderSeedTimezone = if ($envValues.ContainsKey("DEMO_ORDER_SEED_TIMEZONE") -and -not [string]::IsNullOrWhiteSpace($envValues["DEMO_ORDER_SEED_TIMEZONE"])) { $envValues["DEMO_ORDER_SEED_TIMEZONE"] } else { "Asia/Jakarta" }
$disbursementTimezone = if ($envValues.ContainsKey("DISBURSEMENT_TIMEZONE") -and -not [string]::IsNullOrWhiteSpace($envValues["DISBURSEMENT_TIMEZONE"])) { $envValues["DISBURSEMENT_TIMEZONE"] } else { "Asia/Jakarta" }
$xenditBaseUrl = if ($envValues.ContainsKey("XENDIT_BASE_URL") -and -not [string]::IsNullOrWhiteSpace($envValues["XENDIT_BASE_URL"])) { $envValues["XENDIT_BASE_URL"] } else { "https://api.xendit.co" }

Write-Host "Checking gcloud authentication..."
Assert-GCloudAuth

Write-Host "Configuring project and enabling APIs..."
Invoke-GCloud -Args @("config", "set", "project", $ProjectId)
Invoke-GCloud -Args @(
  "services", "enable",
  "run.googleapis.com",
  "cloudbuild.googleapis.com",
  "artifactregistry.googleapis.com",
  "secretmanager.googleapis.com",
  "iam.googleapis.com",
  "--project", $ProjectId
)

Write-Host "Ensuring Artifact Registry repository exists..."
if (-not (Test-GCloud -Args @("artifacts", "repositories", "describe", $Repository, "--location", $Region, "--project", $ProjectId))) {
  Invoke-GCloud -Args @(
    "artifacts", "repositories", "create", $Repository,
    "--project", $ProjectId,
    "--location", $Region,
    "--repository-format", "docker",
    "--description", "Container images for $ServiceName"
  )
}

Write-Host "Ensuring runtime service account exists..."
if (-not (Test-GCloud -Args @("iam", "service-accounts", "describe", $runtimeSaEmail, "--project", $ProjectId))) {
  Invoke-GCloud -Args @(
    "iam", "service-accounts", "create", $RuntimeServiceAccountName,
    "--project", $ProjectId,
    "--display-name", "$ServiceName runtime"
  )
}

Write-Host "Granting Secret Manager access to runtime service account..."
try {
  Invoke-GCloud -Args @(
    "projects", "add-iam-policy-binding", $ProjectId,
    "--member", "serviceAccount:$runtimeSaEmail",
    "--role", "roles/secretmanager.secretAccessor",
    "--condition=None",
    "--quiet"
  )
}
catch {
  $err = $_.Exception.Message
  if ($err -match "PERMISSION_DENIED|setIamPolicy|does not have permission|not authorized") {
    Write-Warning "Could not grant roles/secretmanager.secretAccessor automatically. Ensure this IAM binding exists for $runtimeSaEmail."
    Write-Warning "Manual command: gcloud projects add-iam-policy-binding $ProjectId --member serviceAccount:$runtimeSaEmail --role roles/secretmanager.secretAccessor --condition=None"
  }
  else {
    throw
  }
}

Write-Host "Syncing secrets to Secret Manager..."
Upsert-SecretVersion -SecretName "OR_GEMINI_API_KEY" -SecretValue $envValues["GEMINI_API_KEY"]
Upsert-SecretVersion -SecretName "OR_SUPABASE_SERVICE_ROLE_KEY" -SecretValue $envValues["SUPABASE_SERVICE_ROLE_KEY"]
Upsert-SecretVersion -SecretName "CRON_SHARED_SECRET" -SecretValue $envValues["CRON_SHARED_SECRET"]
Upsert-SecretVersion -SecretName "OR_XENDIT_SECRET_KEY" -SecretValue $envValues["XENDIT_SECRET_KEY"]
Upsert-SecretVersion -SecretName "OR_JUALIN_FORWARD_SHARED_SECRET" -SecretValue $envValues["JUALIN_FORWARD_SHARED_SECRET"]

Write-Host "Building image with Cloud Build (public build args only)..."
$substitutions = @(
  "_IMAGE=$image",
  "_VITE_MAPTILER_KEY=$viteMaptilerKey",
  "_VITE_SUPABASE_URL=$viteSupabaseUrl",
  "_VITE_SUPABASE_ANON_KEY=$viteSupabaseAnonKey",
  "_VITE_API_MODE=$viteApiMode",
  "_VITE_GEMINI_TEXT_MODEL=$viteGeminiTextModel",
  "_VITE_GEMINI_IMAGE_MODEL=$viteGeminiImageModel"
) -join ","

Invoke-GCloud -Args @(
  "builds", "submit",
  "--project", $ProjectId,
  "--region", $Region,
  "--config", "cloudbuild.yaml",
  "--substitutions", $substitutions
)

Write-Host "Deploying Cloud Run service..."
$deployArgs = @(
  "run", "deploy", $ServiceName,
  "--project", $ProjectId,
  "--region", $Region,
  "--image", $image,
  "--service-account", $runtimeSaEmail,
  "--platform", "managed",
  "--port", "3000",
  "--set-env-vars", "NODE_ENV=production,SUPABASE_URL=$viteSupabaseUrl,DEMO_ORDER_SEED_TIMEZONE=$demoOrderSeedTimezone,DISBURSEMENT_TIMEZONE=$disbursementTimezone,XENDIT_BASE_URL=$xenditBaseUrl",
  "--set-secrets", "GEMINI_API_KEY=OR_GEMINI_API_KEY:latest,SUPABASE_SERVICE_ROLE_KEY=OR_SUPABASE_SERVICE_ROLE_KEY:latest,CRON_SHARED_SECRET=CRON_SHARED_SECRET:latest,XENDIT_SECRET_KEY=OR_XENDIT_SECRET_KEY:latest,JUALIN_FORWARD_SHARED_SECRET=OR_JUALIN_FORWARD_SHARED_SECRET:latest"
)

if ($RequireAuth) {
  $deployArgs += "--no-allow-unauthenticated"
}
else {
  $deployArgs += "--allow-unauthenticated"
}

Invoke-GCloud -Args $deployArgs

$previousErrorActionPreference = $ErrorActionPreference
$ErrorActionPreference = "SilentlyContinue"
try {
  $serviceUrlOutput = & $script:GCloudCommand run services describe $ServiceName --project $ProjectId --region $Region --format "value(status.url)"
  $serviceUrlExitCode = $LASTEXITCODE
}
finally {
  $ErrorActionPreference = $previousErrorActionPreference
}

if ($serviceUrlExitCode -ne 0) {
  throw "Deployment completed, but failed to fetch service URL."
}

$serviceUrl = ($serviceUrlOutput -join "`n").Trim()

Write-Host ""
Write-Host "Deployment complete."
Write-Host "Service URL: $serviceUrl"
