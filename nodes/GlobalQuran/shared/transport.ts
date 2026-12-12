import type {
	IDataObject,
	IExecuteFunctions,
	IHttpRequestOptions,
	ILoadOptionsFunctions,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError } from 'n8n-workflow';

export const BASE_URL = 'https://api.globalquran.com';
export const AUDIO_BASE_URL = 'https://audio.globalquran.com/';
export const CREDENTIAL_NAME = 'globalQuranApi';

/**
 * GET a Global Quran API path. The API key is optional: when the node has a Global Quran API
 * credential selected, the request is sent with it (X-API-Key header); otherwise it is sent
 * without a key, which the public API accepts.
 */
export async function globalQuranRequest(
	this: IExecuteFunctions | ILoadOptionsFunctions,
	path: string,
	itemIndex?: number,
): Promise<IDataObject> {
	const options: IHttpRequestOptions = {
		method: 'GET',
		url: `${BASE_URL}${path}`,
		json: true,
		headers: {
			Accept: 'application/json',
		},
	};

	const hasCredential = Boolean(this.getNode().credentials?.[CREDENTIAL_NAME]);

	try {
		if (hasCredential) {
			return (await this.helpers.httpRequestWithAuthentication.call(
				this,
				CREDENTIAL_NAME,
				options,
			)) as IDataObject;
		}
		return (await this.helpers.httpRequest(options)) as IDataObject;
	} catch (error) {
		const err = error as {
			statusCode?: number;
			httpCode?: string;
			response?: { status?: number; data?: { error?: string } };
		};
		const status = err.statusCode ?? err.response?.status ?? Number(err.httpCode);
		const apiMessage = err.response?.data?.error;
		let message: string | undefined;
		if ((status === 400 || status === 404) && typeof apiMessage === 'string') {
			message = `Global Quran API: ${apiMessage}`;
		} else if (status === 404) {
			message =
				'The Global Quran API found no data for this request. Check the edition IDs with Edition > Get Many.';
		} else if (status === 429) {
			message =
				'The Global Quran API rate limit was reached. Wait a minute and try again, or add a free API key.';
		} else if (status === 401) {
			message =
				'The Global Quran API asks for an API key. Get a free key at https://docs.globalquran.com/keys and add it as a Global Quran API credential.';
		}
		throw new NodeApiError(this.getNode(), error as JsonObject, {
			itemIndex,
			...(message ? { message } : {}),
		});
	}
}
