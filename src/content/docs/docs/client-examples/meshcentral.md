---
title: MeshCentral
description: Sign in to the MeshCentral device manager with Pocket ID.
client:
  callbackUrls:
    - https://meshcentral.example.com/auth-oidc-callback
  values:
    - clientId
    - clientSecret
---

Replace `meshcentral.example.com` with the domain of your MeshCentral instance and `id.example.com` with the domain of your Pocket ID instance.

::create-client

## Configure MeshCentral

Update the `authStrategies` object in your `config.json` to match the following, with the **Client ID** and the **Client secret** from Pocket ID:

```json
  "domains": {
    "": {
      "authStrategies": {
        "oidc": {
          "client": {
            "client_id": "<client-id>",
            "client_secret": "<client-secret>",
            "redirect_uri": "https://meshcentral.example.com/auth-oidc-callback"
          },
          "issuer": {
            "issuer": "https://id.example.com"
          }
        }
      }
    }
  }
```
