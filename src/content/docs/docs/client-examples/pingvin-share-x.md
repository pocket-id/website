---
title: Pingvin Share X
description: Sign in to the Pingvin Share X file sharing platform with Pocket ID.
client:
  callbackUrls:
    - https://pingvin.example.com/api/oauth/callback/oidc
  logoutCallbackUrls:
    - https://pingvin.example.com
---

[Pingvin Share X](https://github.com/smp46/pingvin-share-x) is the maintained fork of Pingvin Share, which was archived in 2025.
The steps are the same for both.

::create-client

## Configure Pingvin Share X

1. In Pingvin Share X, open **Administration → Configuration → Social Login**.
2. Scroll down and fill in the fields:
   - **OpenID Connect**: on
   - **OpenID Connect Discovery URI**: the **Discovery URL** from Pocket ID.
   - **Sign out from OpenID Connect**: on, if signing out of Pingvin Share X should also sign you out of Pocket ID.
   - **OpenID Connect scope**: `openid email profile groups`
   - **OpenID Connect Client ID**: the **Client ID** from Pocket ID.
   - **OpenID Connect Client secret**: the **Client secret** from Pocket ID.
3. Click **Save**, then sign out and sign in with OpenID Connect to test it.

See the [Pingvin Share X OAuth documentation](https://smp46.github.io/pingvin-share-x/setup/oauth2login/#openid-connect) for more options.

## Control access with groups

To let Pocket ID groups decide who may use Pingvin Share X and who is an admin, fill in these fields under **Social Login** too:

- **Path to roles in OpenID Connect token**: `groups`
- **OpenID Connect role for general access**: the name of a Pocket ID group, like `pingvin`
- **OpenID Connect role for admin access**: the name of a Pocket ID group, like `pingvin_admin`

Pingvin Share X recommends roles only when Pocket ID is the only sign-in method and password sign-in is turned off.
