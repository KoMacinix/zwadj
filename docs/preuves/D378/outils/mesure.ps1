# D378 - pilote de mesure. Usage : powershell -File mesure.ps1 <serie S1|S2|S3> <n> <dossier> [prefixe]
# Pourquoi : repeter une commande en relevant l'etat machine AVANT et APRES chaque passe, et garder la sortie BRUTE.
# Ecarte : une boucle bash sans etat machine (D270 : une duree sans son etat machine ne renseigne pas).
param([string]$Serie, [int]$N, [string]$Dossier, [string]$Prefixe = "")
$ErrorActionPreference = "Continue"
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding $false
Add-Type -Namespace W -Name P -MemberDefinition '[System.Runtime.InteropServices.DllImport("kernel32.dll")] public static extern uint SetThreadExecutionState(uint f);'
[void][W.P]::SetThreadExecutionState(0x80000001)   # ES_CONTINUOUS | ES_SYSTEM_REQUIRED : poste tenu eveillé (S-338)
Add-Type -AssemblyName System.Windows.Forms
function Etat { $s = if ([System.Windows.Forms.SystemInformation]::PowerStatus.PowerLineStatus -eq 'Online') {'SECTEUR'} else {'BATTERIE'}
  $ram = [int]((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory/1024)
  $c = @(Get-Process chrome -ErrorAction SilentlyContinue).Count; $h = @(Get-Process headless_shell -ErrorAction SilentlyContinue).Count
  "$(Get-Date -Format HH:mm:ss) | $s | RAM libre $ram Mo | chrome $c | headless_shell $h" }
New-Item -ItemType Directory -Force $Dossier | Out-Null
$cmd = switch ($Serie) {
  "S1" { "pnpm --filter @zwadj/client exec vitest run src/components/account/account-settings-view.test.tsx" }
  "S2" { "pnpm --filter @zwadj/client test" }
  "S3" { "pnpm test" }
  default { throw "serie inconnue" } }
$idx = Join-Path $Dossier "_index.txt"
for ($i = 1; $i -le $N; $i++) {
  $nom = "{0}{1}-{2:D2}" -f $Prefixe, $Serie, $i
  $avant = Etat
  if ($avant -notmatch 'SECTEUR') { "ARRET : batterie ($avant)" | Add-Content $idx; break }
  $t0 = Get-Date
  cmd /c "$cmd > `"$Dossier\$nom.txt`" 2>&1"
  $code = $LASTEXITCODE
  $dur = [int]((Get-Date) - $t0).TotalSeconds
  "$nom | code $code | $dur s | avant: $avant | apres: $(Etat)" | Add-Content $idx
}
[void][W.P]::SetThreadExecutionState(0x80000000)   # relache
"relache" | Add-Content $idx
