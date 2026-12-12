---
title: How Nestarc handles support data
description: Learn what Nestarc stores when you contact support, how purchase verification works, when we delete cases and files, and how to request deletion.
---

# How Nestarc handles support data

You and Nestarc support staff can read your cases and attachments. Before sending a message, screenshot or log, remove passwords, access tokens and any personal information we don't need to resolve the issue.

## Sign-in and case records

We use your numeric GitHub account ID and username to connect you to your cases. Your support session lasts up to 12 hours. We use your GitHub access token during sign-in and do not keep it afterward.

We store your account details, case subject, product, category, status, messages and timestamps in Cloudflare D1. We also keep a minimal record of actions on each case, such as closing or reopening it. You can attach one file of up to **5 MiB per message**. We store the file in Cloudflare R2 and its name and size in D1.

## Optional support by email

Where email intake is available, send plain text without attachments to the address shown on the support page. Use up to 120 characters for the subject and 5,000 for the message. We temporarily encrypt and store the sender address, subject and text. Confirmation links expire after 24 hours. Cleanup removes unconfirmed submissions after expiry. When confirming, you can choose to link that inquiry to your signed-in GitHub account. We do not link other cases based on an address match.

For a website case you can also request email replies. The six-digit code sent to your address expires after ten minutes. We encrypt the verified address. If you do not link your inquiry to a GitHub account, you receive replies by email as plain text without attachments. For linked cases, sign in to view attachments on the website. Keep the subject unchanged to reply to the same case. Do not email passwords, keys or sensitive information.

We use Cloudflare Email Service to process mail. We record delivery status and processing times. Identifiers used to prevent duplicates become eligible for deletion after seven days. Disable email in the case or reply with just **STOP** to remove your address and pending deliveries. Confirmed cases follow the retention periods below. We cannot recall emails already sent.

The designated Nestarc operator can review pending submissions before confirmation. Mail to other Nestarc addresses and messages that cannot enter the case workflow, including attachments and automated notices, go to a separate private inbox. We encrypt the original message and attachments in R2, and sender details, subjects and replies in D1. This correspondence does not have an automatic deletion date. You can request its removal through [Nestarc Support](/support/).

## Optional Outbox Console purchase verification

To verify a purchase, get a one-time code from the Outbox Console customer portal and use it to link the purchase to your case. You don't need to send your license key, payment details or email address.

We store a reference with the case so staff can check the purchased version, support expiration date, license status and Paddle transaction ID with the sales server. The purchased version remains usable after support expires. This check is read-only. Support staff cannot charge you or issue a refund through it.

## How long we keep your data

You or a support staff member can close or reopen a case. We keep open cases and their files unless staff approve a deletion request. Closing a case starts the following retention periods.

| Data | When it becomes eligible for deletion |
| --- | --- |
| Attached files | 90 days after the case closes |
| Case, messages, purchase reference and minimal case activity records | 12 calendar months after the case closes |

Reopening a case restarts these periods from the next time it closes. Files already deleted cannot be restored by reopening the case.

## Request deletion or ask a question

For **email-only cases without a GitHub account**, select “Request or cancel deletion of an email-only case” on [Nestarc Support](/support/). Enter the sender address and the full `[N-…]` reference from the confirmation or reply subject. If they match, we send a single-use verification link to that address. The link expires in 15 minutes. A new link replaces the previous one. Check the last digits of the reference in the email and confirm on the site to submit the request. Until staff approve it, you can cancel on the confirmation screen or repeat these steps to get a cancellation link.

You can still use this process after opting out. When you opt out, we remove the address and retain a case-specific keyed hash of the address and reference for verification until approval or case expiry. Requesting a verification email does not restart reply delivery. We temporarily encrypt the address for verification and remove it on use or during cleanup after the link expires. We use a hashed IP address and request count for one hour to limit abuse.

For cases linked to GitHub, sign in to [Nestarc Support](/support/) with the same GitHub account and request deletion in the case. You can cancel your request before approval. Support staff review your request. Once staff approve deletion, you can no longer reply, download attachments or reopen the case.

Approval puts the entire case and its files in the deletion queue, even if the case is open or the retention periods above have not ended.

A daily check identifies eligible cases and files. Staff must complete the deletion. A backlog or a failed cleanup can delay deletion. Backup copies may follow a separate deletion schedule.
