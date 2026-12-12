---
title: How Nestarc handles support data
description: Learn what Nestarc stores when you contact support, how purchase verification works, when we delete cases and files, and how to request deletion.
---

# How Nestarc handles support data

You and Nestarc support staff can read your cases and attachments. Before sending a message, screenshot or log, remove passwords, access tokens and any personal information we don't need to resolve the issue.

## Sign-in and case records

We use your numeric GitHub account ID and username to connect you to your cases. Your support session lasts up to 12 hours. We use your GitHub access token during sign-in and do not keep it afterward.

We store your account details, case subject, product, category, status, messages and timestamps in Cloudflare D1. We also keep a minimal record of actions on each case, such as closing or reopening it. You can attach one file of up to **5 MiB per message**. We store the file in Cloudflare R2 and its name and size in D1.

## Optional Outbox Console purchase verification

To verify a purchase, get a one-time code from the Outbox Console customer portal and use it to link the purchase to your case. You don't need to send your license key, payment details or email address.

We store a reference with the case so staff can check the purchased version, support expiration date, license status and Paddle transaction ID with the sales server. The purchased version remains usable after support expires. This check is read-only. Support staff cannot charge you or issue a refund through it.

## How long we keep your data

You or a support staff member can close or reopen a case. Open cases and their files stay on record until the case is closed or an approved deletion request is processed.

| Data | When it becomes eligible for deletion |
| --- | --- |
| Attached files | 90 days after the case closes |
| Case, messages, purchase reference and minimal case activity records | 12 calendar months after the case closes |

Reopening a case restarts these periods from the next time it closes. Files already deleted cannot be restored by reopening the case.

## Request deletion or ask a question

Sign in to [Nestarc Support](/support/) with the same GitHub account and request deletion in the case. You can cancel your request before approval. Support staff review your request. Once staff approve deletion, you can no longer reply, download attachments or reopen the case.

Starting with the next daily cleanup, we delete approved cases and their files in batches, along with records and files whose retention periods have ended. A backlog or a failed cleanup can delay deletion. Backup copies may follow a separate deletion schedule.
