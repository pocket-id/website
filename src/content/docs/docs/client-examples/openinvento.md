---
title: OpenInvento
description: Sign in to the OpenInvento inventory manager with Pocket ID.
client:
  callbackUrls:
    - https://inventory.example.com/api/oidc/callback/
  launchUrl: https://inventory.example.com
  pkce: true
  values:
    - clientId
    - clientSecret
    - issuerUrl
---

::create-client

## Configure OpenInvento

OpenInvento is set up with environment variables, and single sign-on needs version 1.5.0 or newer.

1. Add these variables to the `openinvento` service in your `docker-compose.yml`, with the values from Pocket ID:
   ```yaml
   environment:
     APP_URL: https://inventory.example.com
     OIDC_ENABLED: 'true'
     OIDC_ISSUER: https://id.example.com
     OIDC_CLIENT_ID: <client-id>
     OIDC_CLIENT_SECRET: <client-secret>
     OIDC_BUTTON_LABEL: Pocket ID
   ```
2. Run `docker compose up -d` to recreate the container.
3. Open OpenInvento and click **Sign in with Pocket ID**.

`APP_URL` is the address you open OpenInvento at, and the callback URL is built from it.

## Optional: Use Pocket ID groups

OpenInvento can decide from your Pocket ID groups who may sign in, who is an administrator and who belongs to which inventory.
In Pocket ID, open **Administration → Groups** and click **Add group** to create the groups `openinvento-users`, `openinvento-admins` and one `openinvento-inv-<name>` per inventory, then add your users to them.
Pocket ID only sends the groups if OpenInvento asks for the `groups` scope.

```yaml
environment:
  OIDC_SCOPES: openid profile email groups
  # Only members of these groups can sign in
  OIDC_ALLOWED_GROUPS: openinvento-users,openinvento-admins
  # Members are instance administrators, everyone else loses that role
  OIDC_ADMIN_GROUP: openinvento-admins
  # Each group with the prefix gets its own inventory, openinvento-inv-workshop becomes "workshop"
  OIDC_GROUP_SYNC: 'true'
  OIDC_INVENTORY_GROUP_PREFIX: openinvento-inv-
```

With group sync on, you manage the members of these inventories in Pocket ID only.

## Optional: Turn off password login

Set `DISABLE_LOCAL_LOGIN` to `'true'` to allow single sign-on only.
The accounts in `LOCAL_LOGIN_USERS` keep their password as a way back in, by default the `INIT_ADMIN_USERNAME` account, and they sign in at `/auth/login?local=1`.
To skip the login page altogether, set `OIDC_AUTO_REDIRECT` to `'true'`.

## Sources

- [OpenInvento single sign-on](https://openinvento.github.io/docs/docs/setup-installation/single-sign-on)
- [OpenInvento single sign-on groups](https://openinvento.github.io/docs/docs/setup-installation/single-sign-on-groups)
