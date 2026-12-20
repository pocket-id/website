---
title: HealthLog
description: Sign in to the HealthLog health tracker with Pocket ID.
client:
  callbackUrls:
    - https://healthlog.example.com/api/auth/oidc/callback
  pkce: true
  values:
    - clientId
    - clientSecret
---

## Requirements

- Self-hosted [HealthLog](https://docs.healthlog.dev/getting-started/self-host-in-10-minutes/)
- HTTPS connection to your HealthLog instance

::create-client

## Verify emails in Pocket ID

Open **Administration → Users** and open each user that should have access.
On the **General** tab, tick **Email address is verified** and click **Save**.
The checkbox only shows while **Email verification** under **Administration → Configuration → Email** isn't **Off**.

:::note
HealthLog can link Pocket ID to an existing profile, for example one created with a password, if Pocket ID returns a verified email that matches it.
:::

## Configure HealthLog

HealthLog OIDC is configured with environment variables.

1. Add these variables to the `app` service, with the values from Pocket ID:
   ```yaml
   OIDC_ISSUER_URL: https://id.example.com
   OIDC_CLIENT_ID: <client-id>
   OIDC_CLIENT_SECRET: <client-secret>
   ```
2. _Optional:_ If the browser reaches Pocket ID at a public address but the backend has to use an internal one, which is common when running Docker on a Synology NAS, pin the hostname on the `app` service:
   ```yaml
   extra_hosts:
     - "id.example.com:<internal-ip-address>"
   ```

### Disable login with password

To harden security, disable password/passkey login by adding the `OIDC_ONLY: true` environment variable.

## Sources

- [HealthLog OIDC configuration guide](https://docs.healthlog.dev/guides/sign-in-and-security/#single-sign-on-oidc)
