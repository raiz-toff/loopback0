---
title: Remote software deployment with PowerShell
description: "Deploy software from a domain controller to member workstations with PowerShell remoting, administrative shares and silent installers."
date: 2026-02-10
tags:
  - PowerShell
  - Windows Server
  - Active Directory
  - Automation
sidebar:
  label: Centralized Deployment
  order: 5
---
## Before you begin

- **Platform:** one Windows Server 2016 domain controller and two Windows 10 PCs in Oracle VM VirtualBox.
- **Domain:** all three machines belong to the domain `Rajkumar.com`.
- **Account:** a domain account with administrator rights on both PCs.

## Topology and addressing

![The server at 10.3.1.1 with Host A PC1 at 10.3.1.2 and Host B PC2 at 10.3.1.3 in the domain Rajkumar.com](images/image2.png)

| Machine | Role              | IP address |
| ------- | ----------------- | ---------- |
| Server  | Domain controller | `10.3.1.1` |
| PC1     | Workstation       | `10.3.1.2` |
| PC2     | Workstation       | `10.3.1.3` |

> **Note:** The three machines share one VirtualBox internal network, `10.3.1.0/24`.

## Script

The script copies each installer to `C:\Temp` on a workstation, runs it silently, then deletes the copy.

```powershell
$HostsList = Get-Content "C:\Remote Install\livepc.txt"
$Folder = "C:\Remote Install\winrar-x64-601.exe", "C:\Remote Install\AnyDesk.exe"

foreach ($Machine in $HostsList) {
    $remotePath = "\\$Machine\c$\Temp"
    $Test = Test-Path -Path $remotePath

    if ($Test -eq $true) {
        Write-Host "Path exists on $Machine. Proceeding with installation."
    } else {
        Write-Host "Path does not exist on $Machine. Creating folder..."
        New-Item -ItemType Directory -Path $remotePath -ErrorAction SilentlyContinue
    }

    Write-Host "Copying files to $remotePath on $Machine..."
    Copy-Item -Path $Folder -Destination $remotePath -Force

    Write-Host "Starting installation on $Machine..."
    Invoke-Command -ComputerName $Machine -ScriptBlock {
        &cmd.exe /c "C:\Temp\winrar-x64-601.exe /silent"
        &cmd.exe /c "C:\Temp\AnyDesk.exe --install /silent" 
        Remove-Item -Path "C:\Temp\winrar-x64-601.exe", "C:\Temp\AnyDesk.exe" -Force -ErrorAction SilentlyContinue
    } -ErrorAction Continue

    Write-Host "Installation complete on $Machine."
}
```

## Run the script

1. On the server, put both installers and the host list in `C:\Remote Install`. Write one workstation name on each line of `livepc.txt`.

   ![The Remote Install folder with the WinRAR installer, the AnyDesk installer and livepc.txt](images/image3.png)

1. Check for the `C:\Temp` folder on each workstation. PC1 has the folder and PC2 does not, so the script creates it on PC2.

   ![The C drive on PC1, with a Temp folder](images/image4.png)
   ![The C drive on PC2, with no Temp folder](images/image5.png)

1. On each workstation, enable Windows Remote Management in an elevated PowerShell session.

   ```powershell
   Enable-PSRemoting -Force
   ```

1. Run the script on the server. Read the console output for each workstation.

   ![The script reports that the path exists on PC1, copies the files and starts the installation](images/image6.png)

## Verify

1. While the script runs, open `C:\Temp` on a workstation.

   Expected result: the folder holds both installers.

   ![The Temp folder on a workstation with the AnyDesk and WinRAR installers](images/image9.png)

1. When the script ends, open `C:\Temp` again.

   Expected result: the folder is empty. The script deletes the installers after it runs them.

   ![The Temp folder on a workstation, empty after the installation](images/image8.png)

1. Open **Control Panel > Programs and Features** on each workstation.

   Expected result: WinRAR and AnyDesk are in the list of installed programs.

## Troubleshoot

- **`Invoke-Command` fails on a workstation:** run `Test-WSMan` with its name from the server. If it fails, run `Enable-PSRemoting -Force` on the workstation.
- **The copy fails with an access error:** the account needs administrator rights on the workstation to open `\\<name>\c$`.
- **A workstation is skipped:** check its name in `livepc.txt`. Run `Test-Connection` with that name.
