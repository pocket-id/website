---
title: Dozzle
description: Sign in to the Dozzle log viewer with Pocket ID.
client:
  callbackUrls:
    - https://dozzle.example.com/api/auth/callback
  logoutCallbackUrls:
    - https://dozzle.example.com/login
  pkce: true
  values:
    - clientId
    - clientSecret
---

## Requirements

- [Dozzle](https://github.com/amir20/dozzle)
- HTTPS connection to your Pocket ID server

Dozzle supports OIDC natively, so there is no need for a middleware proxy anymore.

::create-client

## Configure Dozzle

1. Add the following to your existing Dozzle compose or `.env` file:
   ```yaml
   environment:
       DOZZLE_AUTH_PROVIDER: oidc # do not change.
       DOZZLE_AUTH_OIDC_NAME: pocket-id # this is just a visual control to set the label in the login button, It is not necessary.
       DOZZLE_AUTH_OIDC_ISSUER: https://id.example.com # base domain only, dozzle will automatically fetch the well-known endpoint.
       DOZZLE_AUTH_OIDC_CLIENT_ID: <client-id>
       DOZZLE_AUTH_OIDC_CLIENT_SECRET: <client-secret>
   ```
2. Dozzle requires a custom claim to allow login.
   If you haven't yet, turn on **Custom claims** under **Administration → Configuration → Features** in Pocket ID.
   Then, for each user you want to grant access to Dozzle:
   - In Pocket ID, open **Administration → Users** and click the user.
   - On the **Custom claims** tab, click **Add custom claim**, enter the **Key** `dozzle_roles` with a **Value** such as `all,^shell` and click **Save**.
     This grants full access to the user, minus the ability to attach a shell to containers, for security reasons.
     For the possible values of `dozzle_roles`, see the [Dozzle docs](https://dozzle.dev/guide/authentication/oidc#roles).
3. Restart your Docker Compose stack, and make sure the container is recreated to pick up the environment changes.
