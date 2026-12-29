// Builds the site into dist/, failing on bad content so the live site stays as it is.
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { validate, photosIn, render, renderDemo } = require('./render');

const PAGES = [
    { content: 'site', template: 'index', output: 'index', render },
    { content: 'demo1', template: 'demo1', output: 'Demo1', render: renderDemo },
    { content: 'demo2', template: 'demo2', output: 'Demo2', render: renderDemo },
];

process.chdir(path.join(__dirname, '..'));

async function build() {
    const pages = PAGES.map(page => {
        const data = JSON.parse(fs.readFileSync(`content/${page.content}.json`, 'utf8'));
        try {
            validate(data);
        } catch (err) {
            throw new Error(`${page.content}: ${err.message}`);
        }
        return { ...page, data };
    });

    fs.rmSync('dist', { recursive: true, force: true });
    for (const item of ['assets', 'css', 'js',
        'google8a99f0495f2ef412.html', 'robots.txt', 'sitemap.xml']) {
        fs.cpSync(item, `dist/${item}`, { recursive: true });
    }
    fs.mkdirSync('dist/uploads');

    const photos = {};
    for (const photo of new Set(pages.flatMap(p => photosIn(p.data)))) {
        const { name, base } = path.parse(photo);
        photos[photo] = `/uploads/${encodeURIComponent(name)}.webp`;
        await sharp(`content/uploads/${base}`)
            .rotate()
            .resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true })
            .webp({ quality: 85 })
            .toFile(`dist/uploads/${name}.webp`);
    }

    for (const { template, output, data, render } of pages) {
        fs.writeFileSync(`dist/${output}.html`, render(fs.readFileSync(`templates/${template}.html`, 'utf8'), data, photos));
    }
}

build().catch(err => {
    console.error(`Build stopped: ${err.message}`);
    process.exit(1);
});
