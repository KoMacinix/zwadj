# D378 - S4 : le fichier seul x N sous 12 boucles CPU occupees (methode de D374). DIAGNOSTIC, NON CERTIFIANT.
# Usage : powershell -File charge.ps1 <n> <dossier>
param([int]$N, [string]$Dossier)
$boucles = 1..12 | % { Start-Process node -ArgumentList "-e","const e=Date.now()+900000;while(Date.now()<e){}" -WindowStyle Hidden -PassThru }
Start-Sleep 3
"boucles demarrees : $(@($boucles | ? { -not $_.HasExited }).Count) sur 12" | Add-Content (Join-Path $Dossier "_charge.txt")
& "$PSScriptRoot/mesure.ps1" S1 $N $Dossier "S4-"
$boucles | % { if (-not $_.HasExited) { Stop-Process -Id $_.Id -Force } }
"boucles restantes apres arret : $(@(Get-Process node -ErrorAction SilentlyContinue | ? { $_.StartTime -gt (Get-Date).AddMinutes(-20) } ).Count)" | Add-Content (Join-Path $Dossier "_charge.txt")
