# D362 — CHARGE CONTRÔLÉE et débridée, pour reproduire un échec sous charge : le générateur de calibration de neutralisation/sonde-etat-machine.ps1 (D286 : sans retrait du bridage, la charge n'a pas lieu).
# Usage : powershell -ExecutionPolicy Bypass -File charge.ps1 -Fils <n> -DureeSecondes <s>  — s'arrête seul à l'échéance, ou quand le fichier « stop » (paramètre -Stop) apparaît. PIÈCE (D291).
param([int]$Fils = 12, [int]$DureeSecondes = 900, [string]$Stop = '')
$source = Get-Content -Raw -Encoding UTF8 'neutralisation/sonde-etat-machine.ps1'
$debut = $source.IndexOf('Add-Type -TypeDefinition @"')
$fin = $source.IndexOf('"@', $debut + 30)
if ($debut -lt 0 -or $fin -lt 0) { Write-Output 'ABANDON : bloc de la charge introuvable'; exit 2 }
$type = $source.Substring($source.IndexOf("`n", $debut) + 1, $fin - $source.IndexOf("`n", $debut) - 1)
Add-Type -TypeDefinition $type
$debride = [ZwadjCharge]::Debrider()
$moi = Get-Process -Id $PID
$cpu0 = $moi.TotalProcessorTime
$chrono = [Diagnostics.Stopwatch]::StartNew()
$t = [ZwadjCharge]::Demarrer($Fils)
Write-Output ("{0} charge posee : {1} fils, debridage {2}, pid {3}" -f (Get-Date -Format 'HH:mm:ss'), $Fils, $debride, $PID)
while ($chrono.Elapsed.TotalSeconds -lt $DureeSecondes) {
  Start-Sleep -Seconds 2
  if ($Stop -and (Test-Path $Stop)) { break }
}
$chrono.Stop(); $moi.Refresh()
$brule = ($moi.TotalProcessorTime - $cpu0).TotalSeconds
[ZwadjCharge]::Arreter($t)
Write-Output ("{0} charge retiree : {1:N0} s de CPU consommees sur {2:N0} s de mur (attendu : proche de {3} x le mur)" -f (Get-Date -Format 'HH:mm:ss'), $brule, $chrono.Elapsed.TotalSeconds, $Fils)
