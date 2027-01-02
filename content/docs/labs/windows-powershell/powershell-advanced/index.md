---
title: Active Directory PowerShell admin menu
description: "Menu-driven PowerShell script for user provisioning, group updates, password resets, account locking, and role installs on Windows Server 2016."
date: 2026-02-20
tags:
  - PowerShell
  - Active Directory
  - Windows Server
  - Automation
sidebar:
  label: AD Admin Script (Advanced)
  order: 9
---
## Before you begin

- **Platform:** a Windows Server 2016 domain controller for the domain `Rajkumar.com`.
- **Access:** an elevated PowerShell session with a domain administrator account.
- **Module:** the `ActiveDirectory` PowerShell module. A domain controller has it installed.

## Script

The script shows a menu of eleven choices in a loop. Each choice calls one function.

| Choice | Action                  | Choice | Action               |
| ------ | ----------------------- | ------ | -------------------- |
| 1      | Create a user           | 7      | List users in a group |
| 2      | Create a group          | 8      | Reset a user password |
| 3      | Add a server role       | 9      | Disable a user       |
| 4      | Delete a user           | 10     | Enable a user        |
| 5      | Delete a group          | 11     | Exit                 |
| 6      | Add a user to a group   |        |                      |

```powershell
# directory_admin_advanced.ps1
# Advanced Active Directory Management Suite

Clear-Host

function Create-User {
    param(
        [string]$Username,
        [string]$Password
    )
    $SecurePassword = ConvertTo-SecureString $Password -AsPlainText -Force
    New-ADUser -Name $Username -AccountPassword $SecurePassword -Enabled $true
    Write-Host "User '$Username' created successfully." -ForegroundColor Green
}

function Create-Group {
    param(
        [string]$GroupName
    )
    New-ADGroup -Name $GroupName -GroupScope Global -GroupCategory Security
    Write-Host "Group '$GroupName' created successfully." -ForegroundColor Green
}

function Add-ServerRole {
    param(
        [string]$Role
    )
    Install-WindowsFeature -Name $Role -IncludeManagementTools
    Write-Host "Server role '$Role' installed successfully." -ForegroundColor Green
}

function Delete-User {
    param(
        [string]$Username
    )
    Remove-ADUser -Identity $Username -Confirm:$false
    Write-Host "User '$Username' deleted successfully." -ForegroundColor Green
}

function Delete-Group {
    param(
        [string]$GroupName
    )
    Remove-ADGroup -Identity $GroupName -Confirm:$false
    Write-Host "Group '$GroupName' deleted successfully." -ForegroundColor Green
}

function Add-UserToGroup {
    param(
        [string]$Username,
        [string]$GroupName
    )
    Add-ADGroupMember -Identity $GroupName -Members $Username
    Write-Host "User '$Username' added to group '$GroupName'." -ForegroundColor Green
}

function List-UsersInGroup {
    param(
        [string]$GroupName
    )
    $members = Get-ADGroupMember -Identity $GroupName -Recursive | Where-Object { $_.objectClass -eq 'user' }
    Write-Host "`nUsers in group '$GroupName':" -ForegroundColor Cyan
    $members | ForEach-Object { Write-Host " - $($_.Name)" -ForegroundColor Yellow }
}

function Reset-UserPassword {
    param(
        [string]$Username,
        [string]$NewPassword
    )
    $SecurePassword = ConvertTo-SecureString $NewPassword -AsPlainText -Force
    Set-ADAccountPassword -Identity $Username -Reset -NewPassword $SecurePassword
    Write-Host "Password for user '$Username' has been reset successfully." -ForegroundColor Green
}

function Disable-User {
    param(
        [string]$Username
    )
    Disable-ADAccount -Identity $Username
    Write-Host "User '$Username' has been disabled." -ForegroundColor Yellow
}

function Enable-User {
    param(
        [string]$Username
    )
    Enable-ADAccount -Identity $Username
    Write-Host "User '$Username' has been enabled." -ForegroundColor Green
}

# Main Menu Control Flow
do {
    Write-Host "`n==========================================" -ForegroundColor Cyan
    Write-Host "    Active Directory Management Suite"
    Write-Host "==========================================" -ForegroundColor Cyan
    Write-Host "1. Create a User"
    Write-Host "2. Create a Group"
    Write-Host "3. Add Server Role"
    Write-Host "4. Delete a User"
    Write-Host "5. Delete a Group"
    Write-Host "6. Add User to Group"
    Write-Host "7. List Users in a Group"
    Write-Host "8. Reset User Password"
    Write-Host "9. Disable User"
    Write-Host "10. Enable User"
    Write-Host "11. Exit"
    Write-Host "------------------------------------------" -ForegroundColor Cyan
    
    $choice = Read-Host "Enter your choice (1-11)"
    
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
            $Role = Read-Host "Enter the server role (e.g., DHCP)"
            Add-ServerRole -Role $Role
        }
        4 {
            $Username = Read-Host "Enter the username to delete"
            Delete-User -Username $Username
        }
        5 {
            $GroupName = Read-Host "Enter the group name to delete"
            Delete-Group -GroupName $GroupName
        }
        6 {
            $Username = Read-Host "Enter the username"
            $GroupName = Read-Host "Enter the group name"
            Add-UserToGroup -Username $Username -GroupName $GroupName
        }
        7 {
            $GroupName = Read-Host "Enter the group name"
            List-UsersInGroup -GroupName $GroupName
        }
        8 {
            $Username = Read-Host "Enter the username"
            $NewPassword = Read-Host "Enter the new password"
            Reset-UserPassword -Username $Username -NewPassword $NewPassword
        }
        9 {
            $Username = Read-Host "Enter the username to disable"
            Disable-User -Username $Username
        }
        10 {
            $Username = Read-Host "Enter the username to enable"
            Enable-User -Username $Username
        }
        11 {
            Write-Host "Exiting directory administration suite..." -ForegroundColor Yellow
            break
        }
        default {
            Write-Host "Invalid choice, please try again." -ForegroundColor Red
        }
    }
} while ($choice -ne 11)
```

## Run the script

1. Save the code as `directory_admin_advanced.ps1` on the domain controller.
1. Run the script in the elevated session. The menu appears.

   ```powershell
   .\directory_admin_advanced.ps1
   ```

1. Enter `1` to create a user account. Type the user name and a password that meets the domain policy.

1. Enter `2` to create a security group. Type the group name.

   ![The script creates the group Rajkumar and prints its success message](images/image2.png)

1. Enter the number of each remaining action in turn. Read the coloured message after each one.
1. Enter `11` to exit the script.

## Verify

1. Enter `7` in the menu and type the group name.

   Expected result: the script lists every user that choice `6` added to the group.

1. Check a disabled account. Replace `<name>` with the user name.

   ```powershell
   Get-ADUser -Identity <name>
   ```

   Expected output: `Enabled` is `False` after choice `9`, and `True` after choice `10`.

## Troubleshoot

- **PowerShell does not recognise the AD commands:** the `ActiveDirectory` module is not loaded. Run `Import-Module ActiveDirectory`.
- **The script prints success after a red error:** the functions have no error handling. Read the red text; the action failed.

  ![A weak password: New-ADUser reports a password policy error, and the script still prints its success message](images/image1.png)

- **A user creation or password reset fails:** the password does not meet the domain password policy. Use a longer, complex password.
- **A delete or a group change fails with "cannot find an object":** the name is wrong. Check it with `Get-ADUser` or `Get-ADGroup`.
