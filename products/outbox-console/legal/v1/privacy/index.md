---
title: Nestarc Outbox Console · Privacy notice
description: How Nestarc handles order data, purchases, downloads, support cases and requests to delete data.
lastUpdated: false
pageClass: site-policy
---

# Nestarc Outbox Console · Privacy notice

> v1 · Published December 13, 2026

This notice applies from December 13, 2026. We will post changes and their effective date on the site.

## Services available now

You can read about Outbox Console and its pricing, try the demo and contact Nestarc. **Sales have not started.** The site at console.nestarc.dev does not currently accept orders, payments or license keys, provide installation files or link purchases to support cases. It sets no order or portal session cookies.

For a self-hosted installation, the organization running the console manages its events and retry history. The installed package sends no usage statistics to Nestarc and makes no license checks against the sales server.

## Visits and demo

- **Access and request limits** — Cloudflare may process IP addresses and request details to serve pages and respond to abuse. Nestarc uses IP addresses to limit the frequency of analytics requests and does not store them in the counters database.
- **Usage counts** — We count views of the product, pricing and checkout information pages, visits to the contact redirect, demo opens and retries. Cloudflare D1 stores only totals by UTC date, referral category and event type. These totals have no automatic deletion date. The prelaunch service excludes requests carrying a Do Not Track (DNT) or Global Privacy Control (GPC) signal from these counts.
- **Demo data** — Changes to sample data stay in the current tab and reset when you refresh. The demo does not transmit event IDs or the retry reasons you enter. Your browser saves your selected theme in local storage under `nestarc.outbox.theme` until you clear site data.

## Website and email support

Open a case through [Nestarc Support](/support/?product=outbox-console) or email [support@nestarc.dev](mailto:support@nestarc.dev) without a GitHub account. Send email as plain text without attachments. Omit passwords, keys, payment details and real customer data.

- **Website cases** — We use your numeric GitHub account ID and username to identify your cases. The sign-in verification cookie `__Host-nestarc_oauth` lasts up to 10 minutes and the support session cookie `__Host-nestarc_support` lasts up to 12 hours. Blocking cookies may prevent sign-in. We store a hash of the session identifier and do not keep your GitHub access token after sign-in.
- **Email inquiries** — We use Cloudflare Email Service to process the sender address, subject and message, and record verification and delivery status. The designated operator can review pending inquiries. We open a case when you confirm the inquiry and link it to a GitHub account only if you choose to do so.
- **Case records** — To answer inquiries and maintain case history, we store case numbers, subjects, products, categories, conversations, status, timestamps, read receipts, deletion requests and key actions in Cloudflare D1. Optional website attachments go to private R2 storage, with names and sizes in D1. We count requests per account to limit abuse.

## Retention and deletion

| Category | How we handle it |
| --- | --- |
| Regular cases | We keep open cases and their files. After closure, files become eligible for deletion after 90 days and conversations and key case records after 12 calendar months. If you reopen a case, these periods start again at the next closure. |
| Email verification | New inquiry links expire after 24 hours, codes for receiving email replies to website cases after 10 minutes, and links to request or cancel deletion of email-only cases after 15 minutes. Cleanup removes expired verification data. |
| Duplicate and abuse prevention | Email duplicate detection identifiers become eligible for deletion after 7 days. For requests to delete email-only cases, we use a hashed IP address and request count for one hour. |
| Separate inbox | Only the designated operator can read mail to other Nestarc addresses and messages that cannot enter the regular case workflow, including attachments and automated notices. We encrypt original messages and attachments in R2, and sender details, subjects and replies in D1. There is no automatic deletion date. To request deletion, tell us the receiving address and the date you sent the message. |

We check regular cases for deletion eligibility daily. The operator completes deletion separately. You can cancel a deletion request before approval. Approval makes the case eligible for deletion even if time remains and blocks replies, reopening and file downloads. Backup copies may follow a separate deletion schedule.

Turn off email in the case or reply with just **STOP** to remove your address and pending deliveries. For email-only cases, we keep a keyed hash of the address and case reference together to verify later deletion requests. See the [support data notice](/support/privacy) for instructions.

## If you use purchase features after sales begin

The following describes our plans for each feature if you use it after launch. **Before sales begin**, we will provide separate details on how long we retain order records, license records and backups, which providers handle this information and how international processing works.

| Feature | Information and purpose |
| --- | --- |
| Starting checkout | Even before payment, we record the order, transaction and price IDs, referral category, version, file hash, links to the three applicable policies and when you accepted the license terms and refund policy. This lets us resume checkout, verify the agreement and deliver the purchased version. |
| Payments and refunds | We send order and price IDs to Paddle to create a transaction. Paddle handles buyer and payment details directly. Nestarc verifies signed notifications and stores order status, payment completion time, key revision, notification and order IDs, outcome and processing time to manage access. |
| Customer portal | We check order status and license keys to authorize downloads and count orders and download requests. The signed `__Host-oc` cookie maintains an order or portal session for up to 24 hours. Signing out or clearing cookies removes it. Blocking it may disrupt checkout and portal access. |
| Optional purchase linking | A single-use code valid for 10 minutes links a purchase to a case. The sales server manages the code hash, expiry time, key revision and a random order reference. Support stores only the reference with the case and checks the transaction ID, version, payment completion time, support end time and current status with the sales server. Only support staff can see the transaction ID in the support center. |

The sales order database stores no card numbers, buyer email addresses, raw keys or full payment notifications. Downloads and key recovery require order and license records. Deleting a case removes its purchase reference from support. The sales server and Paddle manage transaction records separately. See the [Paddle privacy policy](https://www.paddle.com/legal/privacy) for details about checkout.

## Privacy questions and requests

The [Nestarc Privacy Policy](/privacy) explains how Cloudflare and GitHub support our current website and customer service, including international processing and provider contacts. Email [privacy@nestarc.dev](mailto:privacy@nestarc.dev) with privacy questions, complaints or requests for access, correction, deletion, restriction of processing or withdrawal of consent. We may verify your identity or your representative’s authority.

---

[Pricing and licensing](/pricing/) · [Commercial license terms](/products/outbox-console/legal/v1/terms/) · [Refund policy](/products/outbox-console/legal/v1/refund/)
