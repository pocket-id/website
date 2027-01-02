---
title: Komga
description: Sign in to the Komga comic and manga server with Pocket ID.
client:
  callbackUrls:
    - https://komga.example.com/login/oauth2/code/pocket-id
  values:
    - clientId
    - clientSecret
    - issuerUrl
---

Komga takes its single sign-on settings from an `application.yml` file in its configuration directory, or from environment variables that carry the same names.

::create-client

The callback URL ends with the `pocket-id` registration key from the configuration below, so the two have to match.

Komga links a sign-in to a Komga account by email, so the address in Pocket ID has to be the same one the account uses.

## Verify emails in Pocket ID

By default Komga turns a sign-in away when Pocket ID doesn't send `email_verified: true`.

1. In Pocket ID, open **Administration → Configuration → Email** and turn on **Treat new addresses as verified**.
2. Open each person under **Administration → Users**, tick **Email address is verified** on the **General** tab and click **Save**.
   The checkbox only shows while **Email verification** on the **Email** tab isn't **Off**.

:::note
To accept unverified emails instead, set `komga.oidc-email-verification: false` in the configuration below.
Only do that when Pocket ID can't mark addresses as verified.
:::

## Configure Komga

1. Create an `application.yml` file in Komga's configuration directory.
   The Docker image reads it from the mounted `/config` folder, and the jar and the desktop app read it from `komga.config-dir`, which is `~/.komga` by default.
2. Add the settings, with the values from Pocket ID:
   ```yaml
   spring:
     security:
       oauth2:
         client:
           registration:
             pocket-id:
               provider: pocket-id
               client-name: Pocket ID
               client-id: <client-id>
               client-secret: <client-secret>
               scope: openid,email,profile
               authorization-grant-type: authorization_code
               redirect-uri: "{baseUrl}/{action}/oauth2/code/{registrationId}"
           provider:
             pocket-id:
               user-name-attribute: preferred_username
               issuer-uri: https://id.example.com
   ```
   - `issuer-uri` is the **Issuer** from Pocket ID, the address of Pocket ID itself.
   - `client-name` is the text on Komga's sign-in button, so use the name your users know Pocket ID by.
   - `user-name-attribute` picks the claim Komga shows as the person's name.
3. _Optional:_ To let Komga create an account on someone's first sign-in, add:
   ```yaml
   komga:
     oauth2-account-creation: true
   ```
   Komga makes the account with a random password the person can change later, for readers such as OPDS or Mihon.
   Without it, a sign-in only works for an address that already has a Komga account.
4. Restart Komga and sign in with the new button to test it.

:::caution
Only turn on `oauth2-account-creation` with a sign-in provider you run yourself, since anyone it accepts gets an account.
:::

:::tip
Docker can set any of these keys as environment variables instead of using the file.
Convert a key by replacing `.` with `_` and dropping the dashes, so `komga.oauth2-account-creation` becomes `KOMGA_OAUTH2ACCOUNTCREATION`.
:::

## Sources

- [Komga social login documentation](https://komga.org/docs/installation/oauth2)
- [Komga configuration options](https://komga.org/docs/installation/configuration)
