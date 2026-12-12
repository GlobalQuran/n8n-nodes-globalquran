import type {
	IDataObject,
	IExecuteFunctions,
	ILoadOptionsFunctions,
	INodeExecutionData,
	INodePropertyOptions,
	INodeType,
	INodeTypeDescription,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError, NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

import { fieldProperties, operationProperties, resourceProperty } from './shared/descriptions';
import {
	fetchEditions,
	fetchReciters,
	getAudioUrl,
	getAyah,
	getEditions,
	getJuz,
	getPage,
	getReciters,
	getSurah,
	getSurahs,
} from './shared/operations';

type Handler = (ctx: IExecuteFunctions, itemIndex: number) => Promise<IDataObject[]>;

const HANDLERS: Record<string, Handler> = {
	'ayah:get': getAyah,
	'surah:get': getSurah,
	'surah:getAll': getSurahs,
	'page:get': getPage,
	'juz:get': getJuz,
	'edition:getAll': getEditions,
	'reciter:getAll': getReciters,
	'reciter:getAudioUrl': getAudioUrl,
};

// Programmatic style: verses from several editions are merged into one list in reading order,
// and audio addresses are built from the reciter and surah lists (two calls), which declarative
// routing cannot express.
export class GlobalQuran implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Global Quran',
		name: 'globalQuran',
		icon: { light: 'file:../../icons/globalquran.png', dark: 'file:../../icons/globalquran.png' },
		group: ['input'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description:
			'Quran text in Arabic with translations, tafsir and transliteration, and audio recitations from GlobalQuran.com',
		defaults: {
			name: 'Global Quran',
		},
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: 'globalQuranApi',
				required: false,
			},
		],
		properties: [resourceProperty, ...operationProperties, ...fieldProperties],
	};

	methods = {
		loadOptions: {
			async getEditions(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
				const editions = await fetchEditions(this);
				return editions.map((e) => ({
					name: `${e.englishName} (${e.language}, ${e.type})`,
					value: e.id,
					description: e.id,
				}));
			},
			async getReciters(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
				const reciters = await fetchReciters(this);
				return reciters
					.map((r) => ({
						name: `${r.name} (${r.language})`,
						value: r.id,
						description: [...new Set(r.media.map((m) => m.mode))].join(', '),
					}))
					.sort((a, b) => a.name.localeCompare(b.name));
			},
		},
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];

		for (let i = 0; i < items.length; i++) {
			try {
				const resource = this.getNodeParameter('resource', i) as string;
				const operation = this.getNodeParameter('operation', i) as string;
				const handler = HANDLERS[`${resource}:${operation}`];
				if (!handler) {
					throw new NodeOperationError(
						this.getNode(),
						`The operation "${operation}" is not supported for "${resource}"`,
						{ itemIndex: i },
					);
				}
				for (const json of await handler(this, i)) {
					returnData.push({ json, pairedItem: { item: i } });
				}
			} catch (error) {
				if (this.continueOnFail()) {
					returnData.push({
						json: { error: (error as Error).message },
						pairedItem: { item: i },
					});
					continue;
				}
				// Both constructors hand back an error that is already of their type.
				if (error instanceof NodeApiError) {
					throw new NodeApiError(this.getNode(), error as unknown as JsonObject, { itemIndex: i });
				}
				throw new NodeOperationError(this.getNode(), error as Error, { itemIndex: i });
			}
		}

		return [returnData];
	}
}
