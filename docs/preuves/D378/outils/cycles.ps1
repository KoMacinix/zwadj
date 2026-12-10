# D378 - S5 : N cycles « demarrer 12 boucles CPU, lancer le fichier UNE fois, arreter les boucles ».
# Pourquoi : S4 a reproduit 1 fois sur 20, la PREMIERE passe apres le demarrage de la charge ; ce schema rejoue ce cas N fois
# (echauffement et charge ne sont PAS separes : on mesure le meme regime avant et apres correction).
# Usage : powershell -File cycles.ps1 <n> <dossier> <prefixe>
param([int]$N, [string]$Dossier, [string]$Prefixe)
New-Item -ItemType Directory -Force $Dossier | Out-Null
Add-Type -Namespace W -Name P -MemberDefinition '[System.Runtime.InteropServices.DllImport("kernel32.dll")] public static extern uint SetThreadExecutionState(uint f);'
[void][W.P]::SetThreadExecutionState(0x80000001)
Add-Type -AssemblyName System.Windows.Forms
for ($i = 1; $i -le $N; $i++) {
  if ([System.Windows.Forms.SystemInformation]::PowerStatus.PowerLineStatus -ne 'Online') { "ARRET batterie" | Add-Content "$Dossier/_index.txt"; break }
  $b = 1..12 | % { Start-Process node -ArgumentList "-e","const e=Date.now()+60000;while(Date.now()<e){}" -WindowStyle Hidden -PassThru }
  Start-Sleep 2
  $nom = "{0}-{1:D2}" -f $Prefixe, $i
  cmd /c "pnpm --filter @zwadj/client exec vitest run src/components/account/account-settings-view.test.tsx > `"$Dossier/$nom.txt`" 2>&1"
  $code = $LASTEXITCODE
  $b | % { try { Stop-Process -Id $_.Id -Force -ErrorAction Stop } catch {} }
  "$nom | code $code | $(Get-Date -Format HH:mm:ss) | node restants $(@(Get-Process node -ErrorAction SilentlyContinue).Count)" | Add-Content "$Dossier/_index.txt"
  Start-Sleep 2
}
[void][W.P]::SetThreadExecutionState(0x80000000)
"fin" | Add-Content "$Dossier/_index.txt"
