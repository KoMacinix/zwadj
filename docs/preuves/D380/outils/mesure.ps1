# D380 - pilote de mesure (copie adaptee de docs/preuves/D378/outils/mesure.ps1).
# Usage : powershell -NoProfile -File mesure.ps1 <serie P|C> <n> <dossier> [debut]
# Pourquoi : repeter UNE commande en releve l'etat machine AVANT et APRES chaque passe (D270) et en garder la sortie BRUTE.
# Ecarte : une boucle bash sans etat machine (une duree sans son etat machine ne renseigne pas, D270).
# Lance depuis la racine telle que `git rev-parse` la rend (lettre de lecteur MAJUSCULE : D360, vitest depuis c:\ charge React deux fois).
param([string]$Serie, [int]$N, [string]$Dossier, [int]$Debut = 1)
$ErrorActionPreference = "Continue"
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding $false
Add-Type -Namespace W -Name P -MemberDefinition '[System.Runtime.InteropServices.DllImport("kernel32.dll")] public static extern uint SetThreadExecutionState(uint f);'
[void][W.P]::SetThreadExecutionState(0x80000001)   # ES_CONTINUOUS | ES_SYSTEM_REQUIRED : poste tenu eveille (S-338)
Add-Type -AssemblyName System.Windows.Forms
Set-Location (git rev-parse --show-toplevel)
function Etat { $s = if ([System.Windows.Forms.SystemInformation]::PowerStatus.PowerLineStatus -eq 'Online') {'SECTEUR'} else {'BATTERIE'}
  $ram = [int]((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory/1024)
  $c = @(Get-Process chrome -ErrorAction SilentlyContinue).Count; $h = @(Get-Process headless_shell -ErrorAction SilentlyContinue).Count
  "$(Get-Date -Format HH:mm:ss) | $s | RAM libre $ram Mo | chrome $c | headless_shell $h" }
New-Item -ItemType Directory -Force $Dossier | Out-Null
$cmd = switch ($Serie) {
  "P" { "pnpm --filter @zwadj/pro exec vitest run src/account/account-settings-page.test.tsx" }
  "C" { "pnpm --filter @zwadj/client exec vitest run src/components/account/account-settings-view.test.tsx" }
  default { throw "serie inconnue" } }
$idx = Join-Path $Dossier "_index.txt"
for ($i = $Debut; $i -le ($Debut + $N - 1); $i++) {
  $nom = "{0}-{1:D3}" -f $Serie, $i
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
