import fs from 'node:fs';
import tape from 'tape';
import nunjucks from 'nunjucks';
import { JSDOM } from 'jsdom';

const tocTemplatePath = new URL(
	'../templates/epub/OEBPS/toc.ncx',
	import.meta.url
);

tape('toc.ncx escapes XML special characters in titles', t => {
	const env = new nunjucks.Environment(null, { autoescape: false });
	const template = fs.readFileSync(tocTemplatePath, 'utf8');
	const xml = env.renderString(template, {
		uuid: '00000000-0000-0000-0000-000000000000',
		title: 'Salt & pepper',
		items: [
			{
				id: 'item-1',
				title: 'Tom & Jerry <Classic>',
				toc: [
					{
						id: 'h-1',
						text: 'Heading & sub',
						subheadings: []
					}
				]
			}
		]
	});

	const dom = new JSDOM(xml, { contentType: 'application/xml' });
	const doc = dom.window.document;
	const parserError = doc.getElementsByTagName('parsererror')[0];
	t.equal(parserError, undefined, 'rendered toc.ncx is well-formed XML');

	const docTitle = doc
		.getElementsByTagName('docTitle')[0]
		.getElementsByTagName('text')[0];
	t.equal(docTitle.textContent, 'Salt & pepper');

	const navLabels = Array.from(doc.getElementsByTagName('navLabel')).map(
		el => el.getElementsByTagName('text')[0].textContent
	);
	t.deepEqual(navLabels, ['Tom & Jerry <Classic>', 'Heading & sub']);

	t.ok(xml.includes('<text>Salt &amp; pepper</text>'));
	t.ok(xml.includes('<text>Tom &amp; Jerry &lt;Classic&gt;</text>'));
	t.end();
});
