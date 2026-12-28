---
title: Staaash
description: Sign in to your Staaash drive with Pocket ID.
client:
  callbackUrls:
    - https://drive.example.com/api/auth/oidc/callback
  pkce: true
  launchUrl: https://drive.example.com
  values:
    - clientId
    - clientSecret
    - issuerUrl
---

## Requirements

- [Staaash](https://staaash.org) 2.1.0 or later, reachable over HTTPS

Replace `drive.example.com` with the domain of your Staaash instance and `id.example.com` with the domain of your Pocket ID instance.

::create-client

## Configure Staaash

1. Add the values to the `.env` file next to Staaash's `docker-compose.yml`:

   ```ini title=".env"
   STAAASH_PUBLIC_URL=https://drive.example.com
   OIDC_ISSUER_URL=https://id.example.com
   OIDC_CLIENT_ID=<client-id>
   OIDC_CLIENT_SECRET=<client-secret>
   OIDC_PROVIDER_NAME=Pocket ID
   ```

2. Run `docker compose up -d`, now and after every later change to `.env`.

The sign-in page now has a **Sign in with Pocket ID** button.

## Connect your account

Staaash doesn't match people by email, so everyone who already has an account connects it once:

1. Sign in to Staaash with your password.
2. Open **Settings** and click **Connect** for **Pocket ID**.

## Add other people

1. In Pocket ID, make sure the client's **Access** tab lets the person in.
2. In Staaash, open **Admin → Users** and click **Invite**.
3. Enter their email and leave **Signs in with** on **Pocket ID**.
4. Send them the invite link, which works once and for 7 days.

To skip invites, set `OIDC_AUTO_REGISTER=true`.
Everyone the **Access** tab lets in then gets an account the first time they sign in, unless there's already a Staaash account with their email.

## Choose admins with a group

Set `OIDC_ADMIN_GROUP` to the **Name** of a Pocket ID group, not its **Friendly name**:

```ini title=".env"
OIDC_ADMIN_GROUP=staaash-admins
```

Staaash checks the group each time someone signs in with Pocket ID.
Members get admin access and everyone else loses it, even if you made them an admin in Staaash.
The owner, who set up Staaash, always keeps it.

## Turn off passwords

Set `OIDC_PASSWORD_LOGIN=false` to leave only the Pocket ID button on the sign-in page.

:::caution
Connect your own account first, or you lock yourself out until you set it back to `true`.
:::

The [Staaash single sign-on guide](https://staaash.org/docs/single-sign-on/) lists every setting.
