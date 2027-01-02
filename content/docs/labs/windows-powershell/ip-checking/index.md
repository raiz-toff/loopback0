---
title: PowerShell IPv4 Address Validator
description: "A PowerShell script that checks whether a string is a valid IPv4 address: four numeric octets, each between 0 and 255."
date: 2026-02-18
tags:
  - PowerShell
  - IPv4
  - Networking
sidebar:
  label: IPv4 Validator Script
  order: 8
---
## Before you begin

- **Platform:** Windows PowerShell on any Windows PC.
- **Account:** a standard user account. The script needs no administrator rights.

## Script

The script splits the input at each dot. It then checks that there are four parts and that each part is a number from 0 to 255.

```powershell
# ip_validator.ps1
# Validate IPv4 addresses with formatting and range checks

Clear-Host
$invalidChars = '[a-zA-Z]'

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "   PowerShell IPv4 Address Validator"
Write-Host "==========================================" -ForegroundColor Cyan

# Prompt user for IP input
$IP = Read-Host "Enter the IP address"
$octets = $IP -split '\.'
$isValid = $true

# Check if the address has exactly 4 octets
if ($octets.Count -eq 4) {
    $i = 0
    Write-Host "IP has valid 4-octet format. Checking values..." -ForegroundColor Yellow
    Start-Sleep -Seconds 1
    
    do {
        $octet = $octets[$i]
        
        # Check for letters or invalid characters
        if ($octet -match $invalidChars) {
            Write-Host "Validation Error: Octet '$octet' is invalid (contains letters/characters)." -ForegroundColor Red
            $isValid = $false
        } 
        # Check numeric range bounds
        elseif ([int]$octet -ge 0 -and [int]$octet -le 255) {
            Write-Host "Octet [$i]: '$octet' is valid." -ForegroundColor Green
        } 
        # Handle out of bounds
        else {
            Write-Host "Validation Error: Octet '$octet' is out of range (must be 0-255)." -ForegroundColor Red
            $isValid = $false
        }
        $i++
    } while ($i -lt $octets.Length -and $isValid)
    
    # Final validation output
    if ($isValid) {
        Write-Host "`nResult: The entered IP address '$IP' is VALID." -ForegroundColor Green
    } else {
        Write-Host "`nResult: The entered IP address '$IP' is INVALID." -ForegroundColor Red
    }
} else {
    Write-Host "Validation Error: The input '$IP' does not match the 4-octet format (X.X.X.X)." -ForegroundColor Red
}
```

## Run the script

1. Save the code as `ip_validator.ps1`.
1. Open PowerShell in the folder that holds the file and run the script.

   ```powershell
   .\ip_validator.ps1
   ```

1. Type an address at the prompt and press **Enter**.

## Verify

1. Run the script once for each test case.

   > **Note:** The screenshots show an earlier version of the script. Its messages have different wording, and the four results are the same.

   | Input                        | Expected result          |
   | ---------------------------- | ------------------------ |
   | Letters in an octet          | Invalid, with the octet named |
   | A correct address            | Valid                    |
   | An octet greater than 255    | Invalid, out of range    |
   | More or fewer than 4 octets  | Format error             |

   Letters in an octet:

   ![The script rejects an address that has letters in an octet](images/image1.png)

   A correct address:

   ![The script accepts a correct IPv4 address](images/image2.png)

   An octet greater than 255:

   ![The script rejects an octet that is out of range](images/image3.png)

   The wrong number of octets:

   ![The script reports a format error for the wrong number of octets](images/image4.png)

## Troubleshoot

- **PowerShell refuses to run the file:** scripts are disabled. Run `Set-ExecutionPolicy -Scope Process RemoteSigned`, then run the script again.
- **A symbol in an octet stops the script with an error:** the script tests for letters only. A symbol such as `!` fails the number conversion.
- **An empty octet passes:** `1..2.3` counts as valid, because PowerShell converts an empty string to 0.
