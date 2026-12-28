// Builds the site into dist/, failing on bad content so the live site stays as it is.
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { validate, render } = require('./render');

process.chdir(path.join(__dirname, '..'));

async function build() {
    const content = JSON.parse(fs.readFileSync('content/site.json', 'utf8'));
    validate(content);

    fs.rmSync('dist', { recursive: true, force: true });
    for (const item of ['assets', 'css', 'js', 'Demo1.html', 'Demo2.html',
        'google8a99f0495f2ef412.html', 'robots.txt', 'sitemap.xml']) {
        fs.cpSync(item, `dist/${item}`, { recursive: true });
    }
    fs.mkdirSync('dist/uploads');

    const photos = {};
    for (const photo of [content.headerPhoto, ...(content.sections || []).map(s => s.photo)].filter(Boolean)) {
        const { name, base } = path.parse(photo);
        photos[photo] = `/uploads/${encodeURIComponent(name)}.webp`;
        await sharp(`content/uploads/${base}`)
            .rotate()
            .resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true })
            .webp({ quality: 85 })
            .toFile(`dist/uploads/${name}.webp`);
    }

    fs.writeFileSync('dist/index.html', render(fs.readFileSync('templates/index.html', 'utf8'), content, photos));
}

build().catch(err => {
    console.error(`Build stopped: ${err.message}`);
    process.exit(1);
});
