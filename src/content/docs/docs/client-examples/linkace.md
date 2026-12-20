---
title: LinkAce
description: Sign in to the LinkAce bookmark archive with Pocket ID.
client:
  callbackUrls:
    - https://linkace.example.com/auth/sso/oidc/callback
  values:
    - clientId
    - clientSecret
---

::create-client

## Configure LinkAce

Set the following environment variables:

```yaml
SSO_ENABLED: true
SSO_OIDC_ENABLED: true
SSO_OIDC_BASE_URL: https://id.example.com
SSO_OIDC_CLIENT_ID: <client-id>
SSO_OIDC_CLIENT_SECRET: <client-secret>
SSO_OIDC_SCOPES: "openid profile email"
```
