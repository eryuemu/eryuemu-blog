export type AtlasCategory = 'creators' | 'blogs' | 'sites' | 'communities';

export interface AtlasCategoryMeta {
	id: AtlasCategory;
	label: string;
	subtitle: string;
}

export interface AtlasItem {
	title: string;
	link: string;
	category: AtlasCategory;
	desc: string;
	avatar?: string;
	platform?: string;
	tags?: string[];
}

export const atlasCategories: AtlasCategoryMeta[] = [
	{
		id: 'creators',
		label: 'UP 主与创作者',
		subtitle: '常看的视频作者与内容创作者。',
	},
	{
		id: 'blogs',
		label: '独立博客与写作者',
		subtitle: '长期订阅或反复回看的文字角落（单向关注，非互换友链）。',
	},
	{
		id: 'sites',
		label: '常去网站与工具',
		subtitle: '日常高频打开的站点、文档库与趁手工具。',
	},
	{
		id: 'communities',
		label: '社区与角落',
		subtitle: '常逛的讨论区、资料站与小众去处。',
	},
];

export const atlasItems: AtlasItem[] = [
	{
		title: '忘川风华录',
		link: 'https://space.bilibili.com/326258472',
		category: 'creators',
		avatar: '/atlas/wangchuan.jpg',
		platform: 'Bilibili',
		desc: '从高中起关注的音乐企划，是我精神世界里重要的一部分，也承载了我对历史与人文的兴趣。',
		tags: ['音乐企划', '历史人文'],
	},
	{
		title: '降星驰',
		link: 'https://space.bilibili.com/108753930',
		category: 'creators',
		avatar: '/atlas/jiangxingchi.jpg',
		platform: 'Bilibili',
		desc: '偶然刷到的 B 站 UP 主，讲的很有见解。',
		tags: ['B站 UP主'],
	},
];
