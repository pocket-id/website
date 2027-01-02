---
title: Pinchflat-NGX
description: Sign in to Pinchflat-NGX with Pocket ID.
client:
  callbackUrls:
    - https://pinchflat-ngx.example.com/auth/oidc/callback
  pkce: true
  values:
    - clientId
    - clientSecret
    - issuerUrl
---

## Requirements

- [Pinchflat-NGX](https://github.com/TheBadFella/Pinchflat-NGX) **2026.9.6** or newer.

::create-client

## Configure Pinchflat-NGX

1. Set the following environment variables in your Pinchflat-NGX compose file:

   ```ini
   OIDC_ISSUER=https://id.example.com
   OIDC_CLIENT_ID=<client-id>
   OIDC_CLIENT_SECRET=<client-secret>
   OIDC_PROVIDER_NAME=Pocket ID
   ```

2. Recreate the container and sign in with Pocket ID to test it.
