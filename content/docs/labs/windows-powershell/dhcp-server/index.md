---
title: Windows Server DHCP role and scopes
description: "Install the DHCP Server role on Windows Server, configure a scope with exclusion ranges, and verify leases on a Windows 10 client."
date: 2026-02-03
tags:
  - Windows Server
  - DHCP
  - Networking
sidebar:
  label: DHCP Server Installation
  order: 3
---
## Before you begin

- **Platform:** Windows Server 2016 in Oracle VM VirtualBox.
- **Server:** the domain controller for `rajkumar.local`, at `192.168.10.5`.
- **Client:** one Windows 10 PC on the same network as the server.
- **Account:** a Domain Administrator account, to authorize the DHCP server.

## Topology and addressing

| Setting         | Value                             |
| --------------- | --------------------------------- |
| Scope range     | `192.168.10.1` to `192.168.10.50` |
| Subnet mask     | `255.255.255.0`                   |
| Exclusion range | `192.168.10.20` to `192.168.10.30` |
| Lease duration  | 8 days                            |
| Router option   | `192.168.10.1`                    |
| DNS servers     | `192.168.10.5`, `8.8.8.8`         |
| Parent domain   | `rajkumar.local`                  |

> **Note:** The router address `192.168.10.1` is also the first address in the scope, so the server can lease it. On a real network, exclude the router address from the scope.

## Task 1: Install the DHCP Server role

1. Open the **Add Roles and Features Wizard** from **Server Manager**.
1. Navigate to the **Server Roles** tab. Check the box for **DHCP Server**.

   ![Step 1 - DHCP Role Selection](images/Lab-1-Rajkumar-Neupane.pdf-1-1.png)

1. Review the selected options in the confirmation tab. Check **Restart the destination server automatically if required**.
1. Click **Install**.

   ![Step 2 - Confirm Installation Options](images/Lab-1-Rajkumar-Neupane.pdf-2-1.png)

1. Wait for the installation to finish.

   ![Step 3 - Installation Progress](images/Lab-1-Rajkumar-Neupane.pdf-3-1.png)

1. Click **Close** when the installation completes.
1. Click the warning flag in **Server Manager**. Select **Complete DHCP Configuration**.

   ![Step 4 - Complete Initial Configuration](images/Lab-1-Rajkumar-Neupane.pdf-4-1.png)

1. Authorize the DHCP server using Domain Administrator credentials in the Post-Install Wizard.
1. Review the security groups summary. Click **Close**.

   ![Step 5 - DHCP Authorization](images/Lab-1-Rajkumar-Neupane.pdf-5-1.png)

## Task 2: Create the scope

1. Open the **DHCP console**.
1. Expand the IPv4 node. Right-click the node and select **New Scope**.
1. Provide a descriptive name for the scope.

    ![Step 6 - New Scope Wizard](images/Lab-1-Rajkumar-Neupane.pdf-5-2.png)

1. Enter the address range `192.168.10.1` to `192.168.10.50` with the subnet mask `255.255.255.0`.

    ![Step 7 - IP Address Range](images/Lab-1-Rajkumar-Neupane.pdf-6-1.png)

1. Enter the exclusion range `192.168.10.20` to `192.168.10.30` and click **Add**.

    ![Step 8 - Add Exclusions](images/Lab-1-Rajkumar-Neupane.pdf-6-2.png)

1. Set the lease duration to 8 days.

    ![Step 9 - Lease Duration](images/Lab-1-Rajkumar-Neupane.pdf-7-1.png)

1. Select **Yes, I want to configure these options now** under **Configure DHCP Options**.
1. Enter `192.168.10.1` on the **Router (Default Gateway)** page. Click **Add**.

    ![Step 10 - Router Option](images/Lab-1-Rajkumar-Neupane.pdf-8-1.png)

1. Enter `rajkumar.local` as the parent domain. Add the DNS servers `192.168.10.5` and `8.8.8.8`.

    ![Step 11 - DNS Settings](images/Lab-1-Rajkumar-Neupane.pdf-9-1.png)
    ![Step 11 - DNS Add](images/Lab-1-Rajkumar-Neupane.pdf-10-1.png)

1. Select **Yes, I want to activate this scope now** on the final page.
1. Click **Finish**.

    ![Step 12 - Activate Scope](images/Lab-1-Rajkumar-Neupane.pdf-11-1.png)

## Verify

1. On the Windows 10 client, open the adapter details and record the starting state.

   Expected result: the adapter has a static address and **DHCP Enabled** shows **No**.

   ![Client adapter details with the static address 192.168.10.20 and DHCP not enabled](images/Lab-1-Rajkumar-Neupane.pdf-12-1.png)

1. Open the Ethernet adapter properties. Select **Obtain an IP address automatically** and **Obtain DNS server address automatically**. Click **OK**.

   ![Adapter properties set to obtain the address and DNS server automatically](images/Lab-1-Rajkumar-Neupane.pdf-13-1.png)

1. Open the Command Prompt and request a lease.

   ```bash
   C:\> ipconfig /renew
   ```

1. Open the adapter details again.

   Expected result: **DHCP Enabled** shows **Yes**, the address is inside the scope, and the DHCP server is `192.168.10.5`.

   ![Client adapter details with a leased address, an 8-day lease and the DHCP server 192.168.10.5](images/Lab-1-Rajkumar-Neupane.pdf-14-1.png)

   > **Note:** The client leased `192.168.10.1`, the same address as the router option. This is why its default gateway is empty.

## Troubleshoot

- **The client gets a `169.254` address:** it did not reach the server. In the DHCP console, check that the server is authorized and the scope is active.
- **The client keeps its old address:** the adapter is still static. Select **Obtain an IP address automatically**, then run `ipconfig /renew`.
- **The client shows no default gateway:** the router option matches the client address. Exclude the router address from the scope.
