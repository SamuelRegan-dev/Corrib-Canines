// Tests that the owner's edits show up correctly and mistakes are rejected.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const { validate, render, renderDemo } = require('../scripts/render');

const template = fs.readFileSync('templates/index.html', 'utf8');
const content = change => ({
    title: 'Dogs',
    headerPhoto: 'a',
    services: [{ name: 'Walk', prices: [{ amount: 15 }], paragraphs: ['One', 'Two'] }],
    ...change,
});
const page = change => {
    validate(content(change));
    return render(template, content(change), { a: '/a.webp' });
};
const priced = amount => ({ services: [{ name: 'Walk', prices: [{ amount }] }] });

test('current content is valid', () => {
    for (const name of ['site', 'demo1', 'demo2']) validate(JSON.parse(fs.readFileSync(`content/${name}.json`, 'utf8')));
});

test('demo pages show edits safely', () => {
    const bad = '"><script>alert(1)</script>';
    const demo = {
        title: bad, slides: [{ photo: 'a', photoDescription: bad }], aboutHeading: bad,
        about: [{ heading: bad, paragraphs: [bad], photo: 'a', photoDescription: bad }, { heading: 'No photo' }],
        servicesHeading: bad, services: [{ name: bad, prices: [{ label: bad, amount: 1, unit: bad }], paragraphs: [bad] }],
        contactHeading: bad,
    };
    validate(demo);
    for (const name of ['demo1', 'demo2']) {
        const html = renderDemo(fs.readFileSync(`templates/${name}.html`, 'utf8'), demo, { a: '/a.webp' });
        assert.doesNotMatch(html, /<script>alert|undefined|null|{{/);
        assert.match(html, /src="\/a.webp"/);
    }
    assert.throws(() => validate({ ...demo, slides: [] }));
    assert.throws(() => validate({ ...demo, about: [{ heading: 'x', photoPosition: '0;color:red' }] }));
});

test('paragraphs and sections can be added or left out', () => {
    assert.match(page(), /One<br><br>Two/);
    assert.match(page({ intro: ['Hi'] }), /<p>Hi<\/p>/);
    assert.match(page({ sections: [{ heading: 'About', photo: 'a', photoDescription: 'Dog' }] }), /<h2>About<[\s\S]*alt="Dog"/);
    for (const blank of [null, undefined, []]) {
        assert.doesNotMatch(page({ intro: blank, sections: blank }), /extra-section|null|undefined/);
    }
});

test('typed HTML is never run', () => {
    const bad = '"><script>alert(1)</script>';
    assert.doesNotMatch(page({
        title: bad,
        intro: [bad],
        services: [{ name: bad, prices: [{ label: bad, amount: 1, unit: bad }], paragraphs: [bad] }],
        sections: [{ heading: bad, photo: 'a', photoDescription: bad, paragraphs: [bad] }],
    }), /<script>alert/);
});

test('mistakes are rejected', () => {
    for (const bad of [
        ...[null, undefined, '', '15', 0, -5, 5000, NaN].map(priced),
        { title: ' ' }, { headerPhoto: null }, { services: [] }, { sections: [{ photo: 'a' }] },
    ]) assert.throws(() => validate(content(bad)));
});
