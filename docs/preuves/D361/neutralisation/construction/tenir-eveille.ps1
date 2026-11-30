Add-Type -Namespace D361 -Name Veille -MemberDefinition '[System.Runtime.InteropServices.DllImport("kernel32.dll")] public static extern uint SetThreadExecutionState(uint f);'
$prec = [D361.Veille]::SetThreadExecutionState([uint32]"0x80000003")
"$(Get-Date -Format 'HH:mm:ss') requete posee (ES_CONTINUOUS | ES_SYSTEM_REQUIRED | ES_DISPLAY_REQUIRED), etat precedent $prec"
Start-Sleep -Seconds 21600
