---
title: Navidrome
description: Sign in to Navidrome with Pocket ID.
client:
  callbackUrls:
    - https://navidrome.example.com/auth/plugin/oidc-login/pocket-id/callback
  values:
    - clientId
    - clientSecret
    - issuerUrl
---

## Requirements

- Navidrome **0.66.0** or newer.
- The [navidrome/oidc-plugin](https://github.com/navidrome/oidc-plugin#installation).

::create-client

## Configure Navidrome through the UI

1. In Navidrome, open **Plugins → OIDC Login**.
2. Fill in the fields:
   - **ID**: `pocket-id`, this value is taken from the **Callback URL** from Pocket ID.
   - **Button Label**: the button text, such as `Sign in with Pocket ID`.
   - **Issuer URL**: the **Issuer** from Pocket ID.
   - **Client ID**: the **Client ID** from Pocket ID.
   - **Client Secret**: the **Client secret** from Pocket ID.
3. Save the settings and sign in with the new button to test it.
