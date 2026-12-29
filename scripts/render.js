// Checks the files in content/ and turns them into HTML, escaping everything the owner types.
const text = v => (v ?? '').trim();
const escape = v => text(v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const format = v => escape(v).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\r?\n/g, '<br>');
const paragraphs = list => (list || []).filter(text).map(format);
const euro = n => `€${Number.isInteger(n) ? n : n.toFixed(2)}`;
const formName = name => escape(name.replace(/\s*\([^)]*\)\s*$/, ''));

const photosIn = ({ headerPhoto, slides, about, sections }) =>
    [headerPhoto, ...[slides, about, sections].flatMap(list => (list || []).map(p => p.photo))].filter(text);

function validate({ title, headerPhoto, slides, services, about, sections }) {
    const check = (ok, message) => { if (!ok) throw new Error(message); };
    check(text(title), 'The main heading is empty');
    check(text(headerPhoto) || (slides?.length && slides.every(s => text(s.photo))), 'The header photo is missing');
    check(services?.length, 'There must be at least one service');
    for (const { name, prices } of services) {
        check(text(name), 'A service has no name');
        check(prices?.length, `${name} has no price`);
        for (const { amount } of prices) {
            check(typeof amount === 'number' && amount > 0 && amount <= 1000, `${name} has an invalid price`);
        }
    }
    for (const s of [...(slides || []), ...(about || []), ...(sections || [])]) {
        check(!text(s.photo) || text(s.photoDescription), 'A photo has no description');
        const position = s.photoPosition ?? 50;
        check(typeof position === 'number' && position >= 0 && position <= 100, 'A photo position must be from 0 to 100');
    }
}

const price = ({ label, amount, unit }) =>
    (text(label) && `${escape(label)} – `) + euro(amount) + (text(unit) && ` ${escape(unit)}`);

const service = s => `
        <div class="price-item">
            <div class="price"><b class="price-name">${escape(s.name)}:</b><br>${s.prices.map(price).join('<br>')}</div>
            <div class="description">${paragraphs(s.paragraphs).join('<br><br>')}</div>
        </div>`;

const section = (s, photos) => `
    <section class="extra-section">
        ${text(s.heading) && `<h2>${escape(s.heading)}</h2>`}
        ${text(s.photo) && `<img src="${photos[s.photo]}" alt="${escape(s.photoDescription)}">`}
        ${paragraphs(s.paragraphs).map(p => `<p>${p}</p>`).join('\n        ')}
    </section>`;

const fill = (template, values) => template.replace(/{{(\w+)}}/g, (_, key) => values[key]);
const serviceOptions = services =>
    services.map(s => `<option value="${formName(s.name)}">${formName(s.name)}</option>`).join('');

function render(template, { title, headerPhoto, intro, services, sections }, photos) {
    const amounts = services.flatMap(s => s.prices.map(p => p.amount));
    return fill(template, {
        TITLE: format(title),
        HEADER_PHOTO: photos[headerPhoto],
        PRICE_RANGE: `${euro(Math.min(...amounts))}-${euro(Math.max(...amounts))}`,
        INTRO: paragraphs(intro).length ? section({ paragraphs: intro }) : '',
        SERVICES: services.map(service).join(''),
        SECTIONS: (sections || []).map(s => section(s, photos)).join(''),
        SERVICE_OPTIONS: serviceOptions(services),
    });
}

const demoSlide = ({ photo, photoDescription }, i, photos) =>
    `<img class="slide${i ? '' : ' is-active'}" src="${photos[photo]}" alt="${escape(photoDescription)}"${i ? '' : ' fetchpriority="high"'}>`;

const demoAbout = (row, i, photos) => `
    <div class="why-row${i % 2 ? ' reverse' : ''}">
        <div class="why-text">
            <h3 class="reveal">${escape(row.heading)}</h3>
            ${paragraphs(row.paragraphs).map(p => `<p class="reveal">${p}</p>`).join('\n            ')}
        </div>
        <div class="why-media reveal">
            ${text(row.photo)
        ? `<img src="${photos[row.photo]}" style="object-position: center ${row.photoPosition ?? 50}%;" alt="${escape(row.photoDescription)}">`
        : `<div class="img-placeholder"><span>Image ${i + 1}</span></div>`}
        </div>
    </div>`;

const demoService = s => `
    <div class="service reveal">
        <h3>${escape(s.name)}</h3>
        <div class="service-price">${s.prices.map(price).join('<span class="sep">·</span>')}</div>
        ${paragraphs(s.paragraphs).map(p => `<p>${p}</p>`).join('\n        ')}
    </div>`;

function renderDemo(template, page, photos) {
    return fill(template, {
        TITLE: format(page.title),
        TITLE_PHONE: format(text(page.titlePhone) || page.title),
        HEADER_PHOTO: photos[page.slides[0].photo],
        SLIDES: page.slides.map((s, i) => demoSlide(s, i, photos)).join('\n        '),
        ABOUT_HEADING: escape(page.aboutHeading),
        ABOUT: (page.about || []).map((row, i) => demoAbout(row, i, photos)).join('\n'),
        SERVICES_HEADING: escape(page.servicesHeading),
        SERVICES: page.services.map(demoService).join('\n'),
        SERVICE_OPTIONS: serviceOptions(page.services),
        CONTACT_HEADING: escape(page.contactHeading),
    });
}

module.exports = { validate, photosIn, render, renderDemo };
