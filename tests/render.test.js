// Tests that the owner's edits show up correctly and mistakes are rejected.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const { validate, render } = require('../scripts/render');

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

test('current content is valid', () => validate(JSON.parse(fs.readFileSync('content/site.json', 'utf8'))));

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
