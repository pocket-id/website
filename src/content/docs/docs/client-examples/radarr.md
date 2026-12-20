---
title: Radarr
description: Sign in to the Radarr dashboard with Pocket ID.
client:
  callbackUrls:
    - https://radarr.example.com/signin-oidc
  pkce: true
  values:
    - clientId
    - clientSecret
    - userId
---

:::note
Native OIDC authentication is supported in Radarr v7.0.3 and later
:::

::create-client

## Configure Radarr

:::caution
Password login is disabled while OIDC authentication is enabled, and it is limited to a **single user**.
:::

### Via the web interface

1. Log in to Radarr
2. Go to **Settings → General** and enable **Show Advanced**.
3. Under **Security**, fill in the following fields:

| Field                   | Value                                                                      |
| ----------------------- | -------------------------------------------------------------------------- |
| Authentication          | `OIDC`                                                                     |
| Authentication Required | `Enabled`                                                                  |
| OIDC Authority          | `https://id.example.com`                                                   |
| OIDC Client ID          | The **Client ID** from Pocket ID                                           |
| OIDC Client Secret      | The **Client secret** from Pocket ID                                       |
| OIDC User               | The **User ID** from Pocket ID, or the user's verified email               |
| OIDC Scopes             | `openid email profile`                                                     |
| OIDC Provider Name      | `Pocket ID` (optional)                                                     |
| Trusted Networks        | The IP address of your reverse proxy (e.g. Caddy, Nginx, Traefik, etc.)    |

4. Click on **Save Changes** and restart Radarr.
5. Click on Login and you will be redirected to Pocket ID for authentication.

### Via the config file

1. Stop Radarr.
2. Fill in the required fields in the `config.xml` file (the file location may vary depending on your setup. For more information, check the [Radarr Appdata Directory](https://wiki.servarr.com/radarr/appdata-directory)).

```xml
# config.xml
<AuthenticationMethod>Oidc</AuthenticationMethod>
<AuthenticationRequired>Enabled</AuthenticationRequired>
<OidcAuthority>https://id.example.com</OidcAuthority>
<OidcClientId>client-id</OidcClientId>
<OidcClientSecret>client-secret</OidcClientSecret>
<OidcUserIdentifier>user-id</OidcUserIdentifier>
<OidcProviderName>Pocket ID</OidcProviderName>
<TrustedNetworks>trusted-ip-address</TrustedNetworks>
```
3. Restart Radarr.
4. Click on Login and you will be redirected to Pocket ID for authentication.

For more information on configuring Radarr, see the [Radarr docs](https://wiki.servarr.com/radarr/settings#host).

## Troubleshooting

:::danger
If for some reason you can't log in, you'll need to manually modify the `config.xml` file, and change the `AuthenticationMethod` back to `Forms` to disable OIDC login.
:::

- Check that the Trusted Networks is set correctly in Radarr, otherwise the login will fail.
- Check that Allowed Hosts is set correctly in Radarr
- If you use the email as the OIDC User, check that it is verified in Pocket ID.