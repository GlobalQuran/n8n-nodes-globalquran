import type { INodeProperties } from 'n8n-workflow';

const TEXT_RESOURCES = ['ayah', 'surah', 'page', 'juz'];

export const resourceProperty: INodeProperties = {
	displayName: 'Resource',
	name: 'resource',
	type: 'options',
	noDataExpression: true,
	options: [
		{
			name: 'Ayah',
			value: 'ayah',
		},
		{
			name: 'Edition',
			value: 'edition',
		},
		{
			name: 'Juz',
			value: 'juz',
		},
		{
			name: 'Page',
			value: 'page',
		},
		{
			name: 'Reciter',
			value: 'reciter',
		},
		{
			name: 'Surah',
			value: 'surah',
		},
	],
	default: 'ayah',
};

export const operationProperties: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['ayah'] } },
		options: [
			{
				name: 'Get',
				value: 'get',
				description: 'Get one ayah in one or more editions side by side',
				action: 'Get an ayah',
			},
		],
		default: 'get',
	},
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['surah'] } },
		options: [
			{
				name: 'Get',
				value: 'get',
				description: 'Get a surah, or part of it, in one or more editions',
				action: 'Get a surah',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'List the 114 surahs with names, number of ayahs, juz and revelation type',
				action: 'Get many surahs',
			},
		],
		default: 'get',
	},
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['page'] } },
		options: [
			{
				name: 'Get',
				value: 'get',
				description: 'Get one page (1 to 604) of the Madinah mushaf in one or more editions',
				action: 'Get a page',
			},
		],
		default: 'get',
	},
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['juz'] } },
		options: [
			{
				name: 'Get',
				value: 'get',
				description: 'Get one juz (1 to 30) in one or more editions',
				action: 'Get a juz',
			},
		],
		default: 'get',
	},
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['edition'] } },
		options: [
			{
				name: 'Get Many',
				value: 'getAll',
				description:
					'List the Quran text editions: Arabic texts, translations, tafsir and transliterations',
				action: 'Get many editions',
			},
		],
		default: 'getAll',
	},
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['reciter'] } },
		options: [
			{
				name: 'Get Audio URL',
				value: 'getAudioUrl',
				description: 'Get the audio file address of a recitation of a surah or one ayah',
				action: 'Get a recitation audio URL',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'List the reciters and their recordings',
				action: 'Get many reciters',
			},
		],
		default: 'getAll',
	},
];

export const fieldProperties: INodeProperties[] = [
	// ---------- what to read ----------
	{
		displayName: 'Reference',
		name: 'reference',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. 2:255',
		description: 'The ayah as surah:ayah (for example 2:255), or its global number from 1 to 6236',
		displayOptions: { show: { resource: ['ayah'], operation: ['get'] } },
	},
	{
		displayName: 'Surah Number',
		name: 'surah',
		type: 'number',
		required: true,
		typeOptions: { minValue: 1, maxValue: 114 },
		default: 1,
		description: 'The surah, from 1 (Al-Fatihah) to 114 (An-Nas)',
		displayOptions: { show: { resource: ['surah'], operation: ['get'] } },
	},
	{
		displayName: 'Page Number',
		name: 'page',
		type: 'number',
		required: true,
		typeOptions: { minValue: 1, maxValue: 604 },
		default: 1,
		description: 'The page of the standard Madinah mushaf, from 1 to 604',
		displayOptions: { show: { resource: ['page'], operation: ['get'] } },
	},
	{
		displayName: 'Juz Number',
		name: 'juz',
		type: 'number',
		required: true,
		typeOptions: { minValue: 1, maxValue: 30 },
		default: 1,
		description: 'The juz (part), from 1 to 30',
		displayOptions: { show: { resource: ['juz'], operation: ['get'] } },
	},
	{
		displayName: 'Edition Names or IDs',
		name: 'editions',
		type: 'multiOptions',
		typeOptions: {
			loadOptionsMethod: 'getEditions',
		},
		default: ['quran-simple', 'en.sahih'],
		description:
			'Choose from the list, or specify IDs using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
		hint: 'For example quran-simple (Arabic) and en.sahih (Sahih International). An expression may list IDs comma-separated.',
		displayOptions: { show: { resource: TEXT_RESOURCES, operation: ['get'] } },
	},
	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: { show: { resource: ['surah'], operation: ['get'] } },
		options: [
			{
				displayName: 'From Ayah',
				name: 'fromAyah',
				type: 'number',
				typeOptions: { minValue: 1 },
				default: 1,
				description: 'First ayah to return',
			},
			{
				displayName: 'To Ayah',
				name: 'toAyah',
				type: 'number',
				typeOptions: { minValue: 1 },
				default: 7,
				description: 'Last ayah to return',
			},
			{
				displayName: 'One Item per Ayah',
				name: 'splitIntoItems',
				type: 'boolean',
				default: false,
				description: 'Whether to output one item per ayah instead of a single item',
			},
		],
	},
	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: { show: { resource: ['page', 'juz'], operation: ['get'] } },
		options: [
			{
				displayName: 'One Item per Ayah',
				name: 'splitIntoItems',
				type: 'boolean',
				default: false,
				description: 'Whether to output one item per ayah instead of a single item',
			},
		],
	},

	// ---------- editions ----------
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: { resource: ['edition'], operation: ['getAll'] } },
		options: [
			{
				displayName: 'Language Code',
				name: 'language',
				type: 'string',
				default: '',
				placeholder: 'e.g. en',
				description: 'Only editions in this language (ISO code such as en, ur, fr or tr)',
			},
			{
				displayName: 'Type',
				name: 'type',
				type: 'options',
				options: [
					{ name: 'Quran (Arabic Text)', value: 'quran' },
					{ name: 'Tafsir', value: 'tafsir' },
					{ name: 'Translation', value: 'translation' },
					{ name: 'Transliteration', value: 'transliteration' },
				],
				default: 'translation',
			},
		],
	},

	// ---------- reciters ----------
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: { resource: ['reciter'], operation: ['getAll'] } },
		options: [
			{
				displayName: 'Language Code',
				name: 'language',
				type: 'string',
				default: '',
				placeholder: 'e.g. ar',
				description: 'Only reciters in this language (ISO code such as ar, en, ur)',
			},
			{
				displayName: 'Name Contains',
				name: 'name',
				type: 'string',
				default: '',
				placeholder: 'e.g. Alafasy',
				description: 'Only reciters whose name or reciter ID contains this text',
			},
			{
				displayName: 'Recording',
				name: 'mode',
				type: 'options',
				options: [
					{ name: 'Verse by Verse', value: 'versebyverse' },
					{ name: 'Whole Surah', value: 'surahbysurah' },
				],
				default: 'versebyverse',
				description: 'Only reciters with this kind of recording',
			},
		],
	},
	{
		displayName: 'Reciter Name or ID',
		name: 'reciter',
		type: 'options',
		required: true,
		typeOptions: {
			loadOptionsMethod: 'getReciters',
		},
		default: '',
		description:
			'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
		displayOptions: { show: { resource: ['reciter'], operation: ['getAudioUrl'] } },
	},
	{
		displayName: 'Surah Number',
		name: 'audioSurah',
		type: 'number',
		required: true,
		typeOptions: { minValue: 1, maxValue: 114 },
		default: 1,
		description: 'The surah, from 1 to 114',
		displayOptions: { show: { resource: ['reciter'], operation: ['getAudioUrl'] } },
	},
	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: { show: { resource: ['reciter'], operation: ['getAudioUrl'] } },
		options: [
			{
				displayName: 'Ayah Number',
				name: 'ayah',
				type: 'number',
				typeOptions: { minValue: 1 },
				default: 1,
				description:
					'Get one ayah of the surah (needs a verse-by-verse recording). Leave this option out for the whole surah.',
			},
			{
				displayName: 'Audio Format',
				name: 'format',
				type: 'options',
				options: [
					{ name: 'MP3', value: 'mp3' },
					{ name: 'Ogg', value: 'ogg' },
				],
				default: 'mp3',
				description: 'Leave this option out for the best available format',
			},
		],
	},

	// ---------- shared paging ----------
	{
		displayName: 'Return All',
		name: 'returnAll',
		type: 'boolean',
		default: false,
		description: 'Whether to return all results or only up to a given limit',
		displayOptions: { show: { operation: ['getAll'] } },
	},
	{
		displayName: 'Limit',
		name: 'limit',
		type: 'number',
		typeOptions: { minValue: 1 },
		default: 50,
		description: 'Max number of results to return',
		displayOptions: { show: { operation: ['getAll'], returnAll: [false] } },
	},
];
