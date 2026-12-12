import type { IDataObject, IExecuteFunctions, ILoadOptionsFunctions } from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';

import { AUDIO_BASE_URL, globalQuranRequest } from './transport';

type Context = IExecuteFunctions | ILoadOptionsFunctions;

const EDITION_ID = /^[A-Za-z0-9._-]{2,64}$/;
const DEFAULT_EDITIONS = ['quran-simple', 'en.sahih'];

export interface Edition extends IDataObject {
	id: string;
	language: string;
	name: string;
	englishName: string;
	nativeName: string;
	type: string;
	source: string;
}

export interface Media extends IDataObject {
	mode: string;
	format: string;
	kbs: number;
	path: string;
}

export interface Reciter extends IDataObject {
	id: string;
	name: string;
	nativeName: string;
	language: string;
	media: Media[];
}

export interface Surah extends IDataObject {
	number: number;
	nameArabic: string;
	nameEnglish: string;
	nameTranslation: string;
	ayahs: number;
	startAyah: number;
	endAyah: number;
	juz: number[];
	revelationType: string;
	revelationOrder: number;
}

interface RawVerse {
	surah?: number;
	ayah?: number;
	verse?: string;
}

// ---------- lists ----------

export async function fetchEditions(ctx: Context, itemIndex?: number): Promise<Edition[]> {
	const reply = await globalQuranRequest.call(ctx, '/v1/quran', itemIndex);
	const list = (reply.quranList ?? {}) as Record<string, IDataObject>;
	return Object.entries(list)
		.filter(([, e]) => e.format === 'text')
		.map(([id, e]) => ({
			id,
			language: String(e.language_code ?? ''),
			name: String(e.name ?? ''),
			englishName: String(e.english_name ?? e.name ?? ''),
			nativeName: String(e.native_name ?? ''),
			type: String(e.type ?? ''),
			source: String(e.source ?? ''),
		}))
		.sort((a, b) => a.id.localeCompare(b.id));
}

export async function fetchReciters(ctx: Context, itemIndex?: number): Promise<Reciter[]> {
	const reply = await globalQuranRequest.call(ctx, '/v2/list/recitor', itemIndex);
	const list = (reply.list ?? {}) as Record<string, IDataObject>;
	const reciters: Reciter[] = [];
	for (const [id, r] of Object.entries(list)) {
		const media: Media[] = [];
		for (const m of Object.values((r.media ?? {}) as Record<string, IDataObject>)) {
			if (m.status !== 'active' || !m.path) continue;
			media.push({
				mode: String(m.mode ?? ''),
				format: String(m.type ?? ''),
				kbs: Number(m.kbs ?? 0),
				path: String(m.path),
			});
		}
		if (media.length === 0) continue;
		// best first: mp3 before ogg, then the highest bitrate
		media.sort((a, b) =>
			a.mode !== b.mode
				? a.mode.localeCompare(b.mode)
				: a.format !== b.format
					? a.format.localeCompare(b.format)
					: b.kbs - a.kbs,
		);
		reciters.push({
			id,
			name: String(r.english_name || r.name || id),
			nativeName: String(r.native_name || r.name || ''),
			language: String(r.language_code ?? ''),
			media,
		});
	}
	return reciters.sort((a, b) => a.id.localeCompare(b.id));
}

export async function fetchSurahs(ctx: Context, itemIndex?: number): Promise<Surah[]> {
	const reply = await globalQuranRequest.call(ctx, '/v1/surah', itemIndex);
	const list = (reply.surahList ?? {}) as Record<string, IDataObject>;
	return Object.values(list)
		.map((s) => ({
			number: Number(s.surah_number),
			nameArabic: String(s.name_arabic ?? ''),
			nameEnglish: String(s.name_english ?? ''),
			nameTranslation: String(s.name_translation ?? ''),
			ayahs: Number(s.ayahs),
			startAyah: Number(s.start_ayah),
			endAyah: Number(s.end_ayah),
			juz: (s.juz as number[]) ?? [],
			revelationType: String(s.revelation_type ?? ''),
			revelationOrder: Number(s.revelation_order),
		}))
		.sort((a, b) => a.number - b.number);
}

function limitResults<T>(ctx: IExecuteFunctions, itemIndex: number, results: T[]): T[] {
	if (ctx.getNodeParameter('returnAll', itemIndex, false) as boolean) return results;
	const limit = ctx.getNodeParameter('limit', itemIndex, 50) as number;
	return results.slice(0, limit);
}

export async function getEditions(
	ctx: IExecuteFunctions,
	itemIndex: number,
): Promise<IDataObject[]> {
	const filters = ctx.getNodeParameter('filters', itemIndex, {}) as IDataObject;
	const language = String(filters.language ?? '')
		.trim()
		.toLowerCase();
	const type = String(filters.type ?? '').trim();
	const editions = (await fetchEditions(ctx, itemIndex)).filter(
		(e) => (!language || e.language.toLowerCase() === language) && (!type || e.type === type),
	);
	return limitResults(ctx, itemIndex, editions);
}

export async function getSurahs(ctx: IExecuteFunctions, itemIndex: number): Promise<IDataObject[]> {
	return limitResults(ctx, itemIndex, await fetchSurahs(ctx, itemIndex));
}

export async function getReciters(
	ctx: IExecuteFunctions,
	itemIndex: number,
): Promise<IDataObject[]> {
	const filters = ctx.getNodeParameter('filters', itemIndex, {}) as IDataObject;
	const language = String(filters.language ?? '')
		.trim()
		.toLowerCase();
	const name = String(filters.name ?? '')
		.trim()
		.toLowerCase();
	const mode = String(filters.mode ?? '').trim();
	const reciters = (await fetchReciters(ctx, itemIndex))
		.filter(
			(r) =>
				(!language || r.language.toLowerCase() === language) &&
				(!name ||
					r.id.toLowerCase().includes(name) ||
					r.name.toLowerCase().includes(name) ||
					r.nativeName.toLowerCase().includes(name)) &&
				(!mode || r.media.some((m) => m.mode === mode)),
		)
		.map((r) => ({
			...r,
			media: r.media.map(({ mode: m, format, kbs }) => ({ mode: m, format, kbs })),
		}));
	return limitResults(ctx, itemIndex, reciters);
}

// ---------- verses ----------

function editionIds(ctx: IExecuteFunctions, itemIndex: number): string[] {
	const raw = ctx.getNodeParameter('editions', itemIndex, DEFAULT_EDITIONS) as string[] | string;
	const list = (Array.isArray(raw) ? raw : String(raw).split(/[,|]/))
		.map((id) => String(id).trim())
		.filter(Boolean);
	const ids = [...new Set(list.length ? list : DEFAULT_EDITIONS)];
	for (const id of ids) {
		if (!EDITION_ID.test(id)) {
			throw new NodeOperationError(ctx.getNode(), `"${id}" is not a valid edition ID`, {
				itemIndex,
				description: 'Use Edition > Get Many to see the edition IDs, for example en.sahih.',
			});
		}
	}
	return ids;
}

function wholeNumber(
	ctx: IExecuteFunctions,
	itemIndex: number,
	name: string,
	label: string,
	max: number,
): number {
	const value = Number(ctx.getNodeParameter(name, itemIndex));
	if (!Number.isInteger(value) || value < 1 || value > max) {
		throw new NodeOperationError(
			ctx.getNode(),
			`${label} must be a whole number from 1 to ${max}`,
			{
				itemIndex,
			},
		);
	}
	return value;
}

interface Verse extends IDataObject {
	reference: string;
	surah: number;
	ayah: number;
	number: number;
	texts: IDataObject;
}

/** Turns the API's { quran: { edition: { globalNumber: verse } } } into verses in reading order. */
function versesOf(
	ctx: IExecuteFunctions,
	itemIndex: number,
	reply: IDataObject,
	ids: string[],
	from = 0,
	to = 0,
): Verse[] {
	const quran = (reply.quran ?? {}) as Record<string, Record<string, RawVerse>>;
	const byNumber = new Map<number, Verse>();
	for (const id of ids) {
		for (const [key, v] of Object.entries(quran[id] ?? {})) {
			const surah = Number(v.surah);
			const ayah = Number(v.ayah);
			if (from && ayah < from) continue;
			if (to && ayah > to) continue;
			const number = Number(key);
			let verse = byNumber.get(number);
			if (!verse) {
				verse = { reference: `${surah}:${ayah}`, surah, ayah, number, texts: {} };
				byNumber.set(number, verse);
			}
			verse.texts[id] = String(v.verse ?? '').trim();
		}
	}
	const verses = [...byNumber.values()].sort((a, b) => a.number - b.number);
	if (verses.length === 0) {
		throw new NodeOperationError(ctx.getNode(), 'The Global Quran API returned no text', {
			itemIndex,
			description: 'Check the edition IDs with Edition > Get Many.',
		});
	}
	return verses;
}

function editionPath(ids: string[]): string {
	return encodeURIComponent(ids.join('|'));
}

function output(
	ctx: IExecuteFunctions,
	itemIndex: number,
	scope: IDataObject,
	ids: string[],
	verses: Verse[],
): IDataObject[] {
	const options = ctx.getNodeParameter('options', itemIndex, {}) as IDataObject;
	if (options.splitIntoItems === true) {
		return verses.map((verse) => ({ ...verse, editions: ids }));
	}
	return [{ ...scope, editions: ids, count: verses.length, verses }];
}

export async function getAyah(ctx: IExecuteFunctions, itemIndex: number): Promise<IDataObject[]> {
	const reference = String(ctx.getNodeParameter('reference', itemIndex, ''))
		.trim()
		.replace(/\s+/g, '');
	const match = /^(\d{1,3}):(\d{1,3})$/.exec(reference);
	const global = /^\d{1,4}$/.test(reference) ? Number(reference) : 0;
	if (match) {
		const surah = Number(match[1]);
		if (surah < 1 || surah > 114 || Number(match[2]) < 1) {
			throw new NodeOperationError(ctx.getNode(), `"${reference}" is not a valid ayah reference`, {
				itemIndex,
			});
		}
	} else if (global < 1 || global > 6236) {
		throw new NodeOperationError(ctx.getNode(), `"${reference}" is not a valid ayah reference`, {
			itemIndex,
			description: 'Use surah:ayah, for example 2:255, or a global ayah number from 1 to 6236.',
		});
	}
	const ids = editionIds(ctx, itemIndex);
	const reply = await globalQuranRequest.call(
		ctx,
		`/v1/ayah/${reference}/${editionPath(ids)}`,
		itemIndex,
	);
	const [verse] = versesOf(ctx, itemIndex, reply, ids);
	return [{ ...verse, editions: ids }];
}

export async function getSurah(ctx: IExecuteFunctions, itemIndex: number): Promise<IDataObject[]> {
	const surah = wholeNumber(ctx, itemIndex, 'surah', 'Surah Number', 114);
	const options = ctx.getNodeParameter('options', itemIndex, {}) as IDataObject;
	const from = Number(options.fromAyah ?? 0) || 0;
	const to = Number(options.toAyah ?? 0) || 0;
	if (from && to && to < from) {
		throw new NodeOperationError(ctx.getNode(), 'To Ayah must not be before From Ayah', {
			itemIndex,
		});
	}
	const ids = editionIds(ctx, itemIndex);
	const reply = await globalQuranRequest.call(
		ctx,
		`/v1/surah/${surah}/${editionPath(ids)}`,
		itemIndex,
	);
	const verses = versesOf(ctx, itemIndex, reply, ids, from, to);
	return output(ctx, itemIndex, { surah }, ids, verses);
}

export async function getPage(ctx: IExecuteFunctions, itemIndex: number): Promise<IDataObject[]> {
	const page = wholeNumber(ctx, itemIndex, 'page', 'Page Number', 604);
	const ids = editionIds(ctx, itemIndex);
	const reply = await globalQuranRequest.call(
		ctx,
		`/v1/page/${page}/${editionPath(ids)}`,
		itemIndex,
	);
	return output(ctx, itemIndex, { page }, ids, versesOf(ctx, itemIndex, reply, ids));
}

export async function getJuz(ctx: IExecuteFunctions, itemIndex: number): Promise<IDataObject[]> {
	const juz = wholeNumber(ctx, itemIndex, 'juz', 'Juz Number', 30);
	const ids = editionIds(ctx, itemIndex);
	const reply = await globalQuranRequest.call(ctx, `/v1/juz/${juz}/${editionPath(ids)}`, itemIndex);
	return output(ctx, itemIndex, { juz }, ids, versesOf(ctx, itemIndex, reply, ids));
}

// ---------- audio ----------

function pickMedia(reciter: Reciter, mode: string, format: string): Media | undefined {
	return reciter.media.find((m) => m.mode === mode && (!format || m.format === format));
}

export async function getAudioUrl(
	ctx: IExecuteFunctions,
	itemIndex: number,
): Promise<IDataObject[]> {
	const reciterId = String(ctx.getNodeParameter('reciter', itemIndex, '')).trim();
	const surahNumber = wholeNumber(ctx, itemIndex, 'audioSurah', 'Surah Number', 114);
	const options = ctx.getNodeParameter('options', itemIndex, {}) as IDataObject;
	const ayah = Number(options.ayah ?? 0) || 0;
	const format = String(options.format ?? '').trim();

	const [reciters, surahs] = await Promise.all([
		fetchReciters(ctx, itemIndex),
		fetchSurahs(ctx, itemIndex),
	]);
	const reciter = reciters.find((r) => r.id === reciterId);
	if (!reciter) {
		throw new NodeOperationError(ctx.getNode(), `Reciter "${reciterId}" was not found`, {
			itemIndex,
			description: 'Use Reciter > Get Many to see the reciter IDs, for example ar.alafasy.',
		});
	}
	const surah = surahs.find((s) => s.number === surahNumber);
	if (!surah) {
		throw new NodeOperationError(ctx.getNode(), 'The surah list from the API is incomplete', {
			itemIndex,
		});
	}
	if (ayah > surah.ayahs) {
		throw new NodeOperationError(
			ctx.getNode(),
			`Surah ${surah.number} (${surah.nameEnglish}) has ${surah.ayahs} ayahs`,
			{ itemIndex },
		);
	}
	const formatNote = format ? ` in ${format}` : '';
	const base = {
		reciter: { id: reciter.id, name: reciter.name, language: reciter.language },
		surah: { number: surah.number, name: surah.nameEnglish, ayahs: surah.ayahs },
	};

	if (ayah) {
		const media = pickMedia(reciter, 'versebyverse', format);
		if (!media) {
			throw new NodeOperationError(
				ctx.getNode(),
				`Reciter ${reciter.id} has no verse-by-verse recording${formatNote}`,
				{ itemIndex, description: 'Leave out Ayah Number to get the whole surah.' },
			);
		}
		const number = surah.startAyah + ayah - 1;
		return [
			{
				...base,
				ayah,
				reference: `${surah.number}:${ayah}`,
				scope: 'ayah',
				format: media.format,
				kbs: media.kbs,
				url: `${AUDIO_BASE_URL}${media.path}${number}.${media.format}`,
			},
		];
	}

	const whole = pickMedia(reciter, 'surahbysurah', format);
	if (whole) {
		return [
			{
				...base,
				scope: 'surah',
				format: whole.format,
				kbs: whole.kbs,
				url: `${AUDIO_BASE_URL}${whole.path}${surah.number}.${whole.format}`,
			},
		];
	}
	// Only verse-by-verse recordings: return the surah as a playlist of ayah files.
	const verse = pickMedia(reciter, 'versebyverse', format);
	if (!verse) {
		throw new NodeOperationError(
			ctx.getNode(),
			`Reciter ${reciter.id} has no recording${formatNote}`,
			{
				itemIndex,
			},
		);
	}
	const urls: string[] = [];
	for (let n = surah.startAyah; n <= surah.endAyah; n++) {
		urls.push(`${AUDIO_BASE_URL}${verse.path}${n}.${verse.format}`);
	}
	return [
		{
			...base,
			scope: 'surah',
			format: verse.format,
			kbs: verse.kbs,
			url: urls[0],
			urls,
			note: 'This reciter has verse-by-verse recordings only, so the surah is a playlist of one file per ayah (urls).',
		},
	];
}
