---
title: Basic Active Directory PowerShell script
description: "A PowerShell script using functions, loops, and a switch-case menu to automate Active Directory user and role administration on Windows Server."
date: 2026-02-16
tags:
  - PowerShell
  - Active Directory
  - Windows Server
sidebar:
  label: AD Admin (Basic)
  order: 7
---
## Before you begin

- **Platform:** a Windows Server domain controller.
- **Access:** an elevated PowerShell session with a domain administrator account.
- **Module:** the `ActiveDirectory` PowerShell module. A domain controller has it installed.

## Script

The script shows a menu in a loop. Each choice calls one function: create a user, create a group, or install a server role.

```powershell
# directory_admin_basic.ps1
# Interactive administration script for AD DS Users, Groups, and Server Roles

function Create-User {
    param(
        [string]$Username,
        [string]$Password
    )
    # Convert password to secure string and create AD User
    $SecurePassword = ConvertTo-SecureString $Password -AsPlainText -Force
    New-ADUser -Name $Username -AccountPassword $SecurePassword -Enabled $true
    Write-Host "User '$Username' created successfully." -ForegroundColor Green
}

function Create-Group {
    param(
        [string]$GroupName
    )
    # Create a Global Security Group in Active Directory
    New-ADGroup -Name $GroupName -GroupScope Global -GroupCategory Security
    Write-Host "Group '$GroupName' created successfully." -ForegroundColor Green
}

function Add-ServerRole {
    param(
        [string]$Role
    )
    # Install the requested Windows Feature with Management Tools
    Install-WindowsFeature -Name $Role -IncludeManagementTools
    Write-Host "Server role '$Role' installed successfully." -ForegroundColor Green
}

# Main Menu Loop
do {
    Write-Host "`n==================================" -ForegroundColor Cyan
    Write-Host "    Select an Administrative Task"
    Write-Host "==================================" -ForegroundColor Cyan
    Write-Host "1. Create a User"
    Write-Host "2. Create a Group"
    Write-Host "3. Add Server Role"
    Write-Host "4. Exit"
    Write-Host "----------------------------------" -ForegroundColor Cyan
    
    $choice = Read-Host "Enter your choice (1-4)"
    
    switch ($choice) {
        1 {
            $Username = Read-Host "Enter the username"
            $Password = Read-Host "Enter the password"
            Create-User -Username $Username -Password $Password
        }
        2 {
            $GroupName = Read-Host "Enter the group name"
            Create-Group -GroupName $GroupName
        }
        3 {
            $Role = Read-Host "Enter the server role (e.g., AD-Domain-Services)"
            Add-ServerRole -Role $Role
        }
        4 {
            Write-Host "Exiting script..." -ForegroundColor Yellow
            break
        }
        default {
            Write-Host "Invalid choice, please try again." -ForegroundColor Red
        }
    }
} while ($choice -ne 4)
```

> **Note:** The script reads the password as plain text. Outside a lab, read it with `Read-Host -AsSecureString`.

## Run the script

1. Save the code as `directory_admin_basic.ps1` on the domain controller.
1. Run the script in the elevated session. The menu appears.

   ```powershell
   .\directory_admin_basic.ps1
   ```

1. Enter `1` to create a user account. Type the user name and the password.
1. Enter `2` to create a security group. Type the group name.
1. Enter `3` to install a server role. Type the feature name, for example `AD-Domain-Services`.
1. Enter `4` to exit the script.

## Verify

1. Check the new user account. Replace `<name>` with the user name.

   ```powershell
   Get-ADUser -Identity <name>
   ```

   Expected output: the account, with `Enabled` set to `True`.

1. Check the new group.

   ```powershell
   Get-ADGroup -Identity <name>
   ```

   Expected output: the group, with `GroupScope` set to `Global` and `GroupCategory` set to `Security`.

1. Check the server role.

   ```powershell
   Get-WindowsFeature -Name <role>
   ```

   Expected output: the role, with `Installed` in the **Install State** column.

## Troubleshoot

- **PowerShell does not recognise `New-ADUser`:** the `ActiveDirectory` module is not loaded. Run `Import-Module ActiveDirectory`.
- **The user creation fails with a password error:** the password does not meet the domain password policy. Use a longer, complex password.
- **A command fails with an access error:** the session is not elevated. Open PowerShell with **Run as administrator**.
- **The script prints success after a red error:** the functions have no error handling. Read the red text; the action failed.
