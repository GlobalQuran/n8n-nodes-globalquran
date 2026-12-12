import type {
	IAuthenticateGeneric,
	Icon,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class GlobalQuranApi implements ICredentialType {
	name = 'globalQuranApi';

	displayName = 'Global Quran API';

	icon: Icon = { light: 'file:../icons/globalquran.png', dark: 'file:../icons/globalquran.png' };

	documentationUrl = 'https://docs.globalquran.com/keys';

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			description:
				'Your free Global Quran API key from https://docs.globalquran.com/keys. It is sent in the X-API-Key header.',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				'X-API-Key': '={{$credentials.apiKey}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: 'https://api.globalquran.com',
			url: '/v1/key/check',
			method: 'GET',
		},
	};
}
