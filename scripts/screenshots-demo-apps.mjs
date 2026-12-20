// Stands in for two apps the screenshots connect Pocket ID to, served over HTTPS in a container next to Pocket ID
// orders.example.com accepts SCIM provisioning, and app.example.com hosts a client ID metadata document
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import https from 'node:https';

const metadataDocumentUrl = 'https://app.example.com/oauth/client.json';

const tls = { cert: fs.readFileSync('/tls/cert.pem'), key: fs.readFileSync('/tls/key.pem') };

https
	.createServer(tls, async (req, res) => {
		let body = '';
		for await (const chunk of req) body += chunk;
		const url = new URL(req.url, `https://${req.headers.host}`);
		const send = (status, type, payload) => {
			res.writeHead(status, payload === undefined ? {} : { 'Content-Type': type });
			res.end(payload === undefined ? undefined : JSON.stringify(payload));
		};

		if (url.href === metadataDocumentUrl && req.method === 'GET') {
			return send(200, 'application/json', {
				client_id: metadataDocumentUrl,
				client_name: 'Notes',
				redirect_uris: ['https://app.example.com/callback'],
				token_endpoint_auth_method: 'none'
			});
		}

		// The SCIM endpoint keeps nothing, so every sync finds it empty and provisions everyone again, which is all a capture needs
		if (url.host === 'orders.example.com' && url.pathname.startsWith('/scim/v2/')) {
			const type = 'application/scim+json';
			if (req.method === 'GET')
				return send(200, type, {
					schemas: ['urn:ietf:params:scim:api:messages:2.0:ListResponse'],
					totalResults: 0,
					Resources: []
				});
			if (req.method === 'POST') return send(201, type, { ...JSON.parse(body), id: randomUUID() });
			if (req.method === 'PUT') return send(200, type, JSON.parse(body));
			if (req.method === 'DELETE') return send(204);
		}

		send(404);
	})
	.listen(443);
