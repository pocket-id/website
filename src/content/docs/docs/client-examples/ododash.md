---
title: OdoDash
description: Sign in to the OdoDash vehicle tracker with Pocket ID.
client:
  callbackUrls:
    - https://ododash.example.com/auth/oidc/callback
  pkce: true
  launchUrl: https://ododash.example.com
  values:
    - clientId
    - clientSecret
    - issuerUrl
---

## Requirements

- [OdoDash](https://ododash.dev) 0.58.0 or later

Replace `ododash.example.com` with the domain of your OdoDash instance.

::create-client

OdoDash always sends a PKCE challenge, so leave **PKCE** turned on.

## Configure OdoDash

OdoDash reads its OIDC settings from environment variables only.
Sign-in with Pocket ID turns on once the issuer, client ID and client secret are all set, and password login keeps working next to it.

```yaml title="compose.yaml"
services:
  ododash:
    environment:
      APP_URL: https://ododash.example.com
      OIDC_ISSUER: https://id.example.com
      OIDC_CLIENT_ID: <Client ID>
      OIDC_CLIENT_SECRET: <Client secret>
      OIDC_PROVIDER_NAME: Pocket ID
```

| Variable | What goes in it |
| --- | --- |
| `APP_URL` | The public URL of OdoDash, which it uses to build the callback URL |
| `OIDC_ISSUER` | The **Issuer** from Pocket ID |
| `OIDC_CLIENT_ID` | The **Client ID** from Pocket ID |
| `OIDC_CLIENT_SECRET` | The **Client secret** from Pocket ID |
| `OIDC_PROVIDER_NAME` | The name on the sign-in button, `SSO` if you leave it out |

Restart OdoDash, and the sign-in page shows a **Sign in with Pocket ID** button.

## Connect your account

OdoDash doesn't match a Pocket ID sign-in to an existing account by itself.
Each person connects their own account once:

1. Sign in to OdoDash with your username and password.
2. Open **Settings → Account & Security**.
3. Under **Single sign-on**, click **Connect Pocket ID** and sign in with Pocket ID.

The account then shows **Connected**, and from now on **Sign in with Pocket ID** opens it directly.
The account keeps its admin flag and role, since connecting only stores your Pocket ID user ID.

### Connect accounts by email

To skip that step, set `OIDC_LINK_BY_EMAIL=true`.
OdoDash then connects a Pocket ID sign-in to the account with the same email the first time someone signs in.

:::caution
OdoDash doesn't verify the email addresses people type in their profile.
Only turn this on if you trust everyone who has an OdoDash account, or turn it off again once everyone has connected.
:::

### Create accounts on first sign-in

With `OIDC_AUTO_CREATE=true`, OdoDash creates an account for someone who signs in with Pocket ID and has none yet.
New accounts get the read-only **Viewer** role.
An admin can give them another role under **Settings → Users**.

## Roles and groups

OdoDash doesn't read groups or custom claims from Pocket ID.
Admins and roles (**Editor**, **Contributor** and **Viewer**) are managed in OdoDash under **Settings → Users**.
To limit who can sign in at all, pick the allowed groups on the client's **Access** tab in Pocket ID.

## Troubleshooting

### "This sign-in is not connected to an account yet"

The Pocket ID user isn't connected to an OdoDash account.
Connect it as described in [Connect your account](#connect-your-account), or turn on `OIDC_LINK_BY_EMAIL` or `OIDC_AUTO_CREATE`.

### "Your email address is not verified at the sign-in provider"

Pocket ID sent `email_verified: false`, and OdoDash refuses to connect or create accounts by email then.
Open **Administration → Users** in Pocket ID, open the user and tick **Email address is verified** on the **General** tab.

### Pocket ID says the callback URL is invalid

OdoDash built a callback URL that doesn't match the client.
Set `APP_URL` to the address people use to reach OdoDash, or set `OIDC_REDIRECT_URI` to the full callback URL.

## Sources

[OdoDash single sign-on configuration](https://github.com/moshiur-hridoy/OdoDash/blob/ododash-release/docs/configuration.md#single-sign-on-openid-connect)
