# Warns when drive C is running low (30 Nov 2026: extra copies of the code filled it twice in a week).
# Run daily by the Windows task "MyIsraelRental disk check" (scripts/disk-check.ps1 -Install sets it up).
# Shows a pop-up only when free space is under the limit; otherwise does nothing.
param([int]$LimitGB = 15, [switch]$Install)
if ($Install) {
  $action = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$PSCommandPath`""
  Register-ScheduledTask -TaskName 'MyIsraelRental disk check' -Action $action -Trigger (New-ScheduledTaskTrigger -Daily -At 10am) -Force | Out-Null
  'Installed: runs daily at 10:00.'
  return
}
$free = [math]::Round((Get-PSDrive C).Free / 1GB, 1)
if ($free -ge $LimitGB) { return }
Add-Type -AssemblyName PresentationFramework
[System.Windows.MessageBox]::Show("Drive C has only $free GB free.`n`nAsk Claude to clean up disk space. It can list the extra copies of the code with:`nnode scripts/remove-worktree.mjs --report", 'Low disk space', 'OK', 'Warning') | Out-Null
