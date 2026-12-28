// Checks content/site.json and turns it into HTML, escaping everything the owner types.
const text = v => (v ?? '').trim();
const escape = v => text(v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const format = v => escape(v).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\r?\n/g, '<br>');
const paragraphs = list => (list || []).filter(text).map(format);
const euro = n => `€${Number.isInteger(n) ? n : n.toFixed(2)}`;
const formName = name => escape(name.replace(/\s*\([^)]*\)\s*$/, ''));

function validate({ title, headerPhoto, services, sections }) {
    const check = (ok, message) => { if (!ok) throw new Error(message); };
    check(text(title), 'The main heading is empty');
    check(text(headerPhoto), 'The header photo is missing');
    check(services?.length, 'There must be at least one service');
    for (const { name, prices } of services) {
        check(text(name), 'A service has no name');
        check(prices?.length, `${name} has no price`);
        for (const { amount } of prices) {
            check(typeof amount === 'number' && amount > 0 && amount <= 1000, `${name} has an invalid price`);
        }
    }
    for (const s of sections || []) {
        check(!text(s.photo) || text(s.photoDescription), 'A section photo has no description');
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

function render(template, { title, headerPhoto, intro, services, sections }, photos) {
    const amounts = services.flatMap(s => s.prices.map(p => p.amount));
    const values = {
        TITLE: format(title),
        HEADER_PHOTO: photos[headerPhoto],
        PRICE_RANGE: `${euro(Math.min(...amounts))}-${euro(Math.max(...amounts))}`,
        INTRO: paragraphs(intro).length ? section({ paragraphs: intro }) : '',
        SERVICES: services.map(service).join(''),
        SECTIONS: (sections || []).map(s => section(s, photos)).join(''),
        SERVICE_OPTIONS: services.map(s => `<option value="${formName(s.name)}">${formName(s.name)}</option>`).join(''),
    };
    return template.replace(/{{(\w+)}}/g, (_, key) => values[key]);
}

module.exports = { validate, render };
