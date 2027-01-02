---
title: Windows Server Group Policy (GPO) setup
description: "Create a Group Policy Object that removes power options for users, link it to an OU, and verify it on a client workstation."
date: 2026-02-05
tags:
  - Windows Server
  - Group Policy
  - Active Directory
sidebar:
  label: Group Policy Management
  order: 4
---
## Before you begin

- **Platform:** a Windows Server 2016 domain controller for `rajkumar.local`.
- **Client:** one Windows 10 PC that is joined to the domain.
- **Account:** a domain user account in the `CST170` OU, to test the policy.

## Task 1: Create the GPO and link it to the OU

1. Log in to the Domain Controller.
1. Open **Server Manager**. Click **Tools** and select **Group Policy Management**.

   ![Step 1 - Open GPMC](images/LAB-2-Rajkumar-Neupane.pdf-1-1.png)

1. Expand the console tree. Navigate to **Forest: rajkumar.local > Domains > rajkumar.local**.
1. Locate the `CST170` Organizational Unit.

   ![Step 2 - Locate OU](images/LAB-2-Rajkumar-Neupane.pdf-2-1.png)

1. Right-click the **CST170** OU. Select **Create a GPO in this domain, and Link it here...**.
1. Enter `New Policy Rajkumar` as the GPO name. Click **OK**.

   ![Step 3 - Create and Link GPO](images/LAB-2-Rajkumar-Neupane.pdf-3-1.png)

## Task 2: Configure the policy setting

1. Right-click the newly created GPO under the `CST170` OU. Select **Edit**.

   ![Step 4 - Edit GPO](images/LAB-2-Rajkumar-Neupane.pdf-4-1.png)

1. Navigate to the Start Menu administrative templates path. Select **User Configuration > Policies > Administrative Templates > Start Menu and Taskbar**.
1. Locate the **Remove and prevent access to the Shut Down, Restart, Sleep, and Hibernate commands** setting.
1. Double-click the setting. Change the value to **Enabled**. Click **OK**.

    ![Step 5 - Configure Settings](images/LAB-2-Rajkumar-Neupane.pdf-5-1.png)

## Task 3: Enforce the link

1. Return to the Group Policy Management Console.
1. Verify the GPO link status shows **Link Enabled** on the `CST170` OU.
1. Right-click the link and select **Enforced**.

    ![Step 6 - GPO Enforced](images/LAB-2-Rajkumar-Neupane.pdf-6-1.png)
    ![Step 6 - GPMC Verification](images/LAB-2-Rajkumar-Neupane.pdf-6-2.png)

## Verify

1. Sign in to the Windows 10 client with a domain user account from the `CST170` OU.
1. Open the Command Prompt and apply the policy.

   ```bash
   C:\> gpupdate /force
   ```

1. Open the **Start** menu and click the **Power** icon.

   Expected result: the menu has no **Shut down**, **Restart** or **Sleep** command.

   ![The Start menu power button on the client with the power commands removed](images/LAB-2-Rajkumar-Neupane.pdf-7-1.png)

## Troubleshoot

- **The power commands still appear:** sign out and sign in again. A user policy applies at sign-in.
- **The policy does not reach the user:** run `gpresult /r` on the client. The GPO must be in the list of applied policies.
- **The GPO is not in the list:** the user account is not in the `CST170` OU. Move the account into the OU.
