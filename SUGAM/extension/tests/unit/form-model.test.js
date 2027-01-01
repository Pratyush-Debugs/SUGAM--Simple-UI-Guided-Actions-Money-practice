const test = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const { SugamFormModel } = require('../../shared/form-model.js');

const dom = (body) => new JSDOM(`<body>${body}</body>`).window.document;
const questionsOf = (doc, options) =>
  SugamFormModel.buildQuestions(SugamFormModel.pickMainFields(doc, options), options);

const PIZZA = `
<form action="/post">
  <label>Customer name: <input name="custname"></label>
  <label>Telephone: <input type="tel" name="custtel"></label>
  <fieldset><legend>Pizza Size</legend>
    <p><label><input type="radio" name="size" value="small"> Small</label></p>
    <p><label><input type="radio" name="size" value="medium"> Medium</label></p>
    <p><label><input type="radio" name="size" value="large"> Large</label></p>
  </fieldset>
  <fieldset><legend>Pizza Toppings</legend>
    <label><input type="checkbox" name="topping" value="bacon"> Bacon</label>
    <label><input type="checkbox" name="topping" value="cheese"> Extra Cheese</label>
  </fieldset>
  <label>Delivery time: <input type="time" name="delivery"></label>
  <button>Submit</button>
</form>`;

test('radio buttons are one "choose one" question and checkboxes one "choose all" question', () => {
  const questions = questionsOf(dom(PIZZA));
  assert.deepEqual(
    questions.map((q) => [q.kind, q.label]),
    [
      ['text', 'Customer name:'],
      ['text', 'Telephone:'],
      ['choice', 'Pizza Size'],
      ['multi', 'Pizza Toppings'],
      ['text', 'Delivery time:']
    ]
  );
  assert.deepEqual(
    questions[2].options.map((o) => o.label),
    ['Small', 'Medium', 'Large']
  );
  assert.deepEqual(
    questions[3].options.map((o) => o.label),
    ['Bacon', 'Extra Cheese']
  );
});

test('a lone checkbox is a yes/no question and keeps its own label', () => {
  const [q] = questionsOf(dom('<form><label><input type="checkbox" name="agree"> I agree to the terms</label></form>'));
  assert.equal(q.kind, 'check');
  assert.equal(q.label, 'I agree to the terms');
});

test('file pickers and private fields become notices, never typed answers', () => {
  const doc = dom(`<form>
    <label for="f">Photo</label><input id="f" type="file">
    <label for="p">Password</label><input id="p" type="password">
  </form>`);
  const questions = questionsOf(doc, { isSensitive: (el) => el.type === 'password' });
  assert.deepEqual(
    questions.map((q) => q.kind),
    ['file', 'private']
  );
});

test('a label that wraps its dropdown does not include the options in the question', () => {
  const doc = dom(
    '<form><label>Dropdown (select) <select name="d"><option>One</option><option>Two</option></select></label></form>'
  );
  assert.equal(questionsOf(doc)[0].label, 'Dropdown (select)');
});

test('a custom dropdown (role=combobox) is left for the user to choose on the website', () => {
  const doc = dom(`<form>
    <label for="state">Select State</label><input id="state" type="text" role="combobox" aria-haspopup="true">
    <label for="name">Name</label><input id="name" type="text">
    <label for="s">Size</label><select id="s"><option>A</option></select>
  </form>`);
  assert.deepEqual(
    questionsOf(doc).map((q) => q.kind),
    ['custom', 'text', 'select']
  );
});

test('a label that is not linked with for= is found from the page layout (demoqa style)', () => {
  const doc = dom(`<form>
    <div class="row"><div class="col"><label id="userEmail-label">Email</label></div>
      <div class="col"><input id="userEmail" placeholder="name@example.com"></div></div>
    <div class="row"><div class="col"><label>Gender</label></div>
      <div class="col">
        <div><input type="radio" name="gender" id="g1" value="Male"><label for="g1">Male</label></div>
        <div><input type="radio" name="gender" id="g2" value="Female"><label for="g2">Female</label></div>
      </div></div>
  </form>`);
  const questions = questionsOf(doc);
  assert.equal(questions[0].label, 'Email'); // not the placeholder "name@example.com"
  assert.equal(questions[1].kind, 'choice');
  assert.equal(questions[1].label, 'Gender');
  assert.deepEqual(
    questions[1].options.map((o) => o.label),
    ['Male', 'Female']
  );
});

test('machine-made names are never used as a label', () => {
  const doc = dom('<form><input id="react-select-3-input"><input name="a1b2c3d4e5f6"></form>');
  const questions = questionsOf(doc, { fallbackLabel: 'Question' });
  assert.deepEqual(
    questions.map((q) => q.label),
    ['Question', 'Question']
  );
});

test('a site search box and a cookie banner are not the form', () => {
  const doc = dom(`
    <header><form role="search"><input type="search" name="q"></form></header>
    <div class="cookie-banner"><form><input type="radio" name="c" id="a"><input type="radio" name="c" id="b"></form></div>
    <p>Just an article.</p>`);
  assert.deepEqual(SugamFormModel.pickMainFields(doc), []);
});

test('with a search box above the real form, only the real form is used', () => {
  const doc = dom(`
    <form action="/search"><input name="q" placeholder="Search site"></form>
    <form id="main"><label for="n">Name</label><input id="n"><label for="p">Phone</label><input id="p" type="tel"></form>`);
  const fields = SugamFormModel.pickMainFields(doc);
  assert.deepEqual(
    fields.map((f) => f.id),
    ['n', 'p']
  );
});

test('a form whose fields merely mention search is still a form', () => {
  const doc = dom(`<form>
    <label for="a">From</label><input id="a" name="search-from">
    <label for="b">To</label><input id="b" name="search-to"></form>`);
  assert.equal(questionsOf(doc).length, 2);
});

test('the browser rules (pattern, min, max, length) are used to check answers', () => {
  const doc = dom('<form><input id="n" type="number" min="1" max="10"><input id="p" pattern="[0-9]{6}"></form>');
  const number = doc.getElementById('n');
  assert.equal(SugamFormModel.validityProblem(number, '5'), '');
  assert.notEqual(SugamFormModel.validityProblem(number, '50'), '');
  assert.equal(SugamFormModel.validityProblem(doc.getElementById('p'), '751001'), '');
  assert.notEqual(SugamFormModel.validityProblem(doc.getElementById('p'), '75'), '');
});

test('a question written as plain text beside the field (not a <label>) is still found', () => {
  const doc = dom(`<form>
    <div class="row"><div class="col">Gender</div><div class="col">
      <div><input type="radio" name="g" id="g1" value="M"><label for="g1">Male</label></div>
      <div><input type="radio" name="g" id="g2" value="F"><label for="g2">Female</label></div></div></div>
    <div class="row"><div class="col">Subjects</div><div class="col"><input id="s"></div></div>
  </form>`);
  const questions = questionsOf(doc);
  assert.equal(questions[0].label, 'Gender');
  assert.equal(questions[1].label, 'Subjects');
});

test('checkboxes with no name that sit side by side are one group', () => {
  const doc = dom(`<form>
    <div class="row"><div class="col">Hobbies</div><div class="col">
      <div><input type="checkbox" id="h1"><label for="h1">Sports</label></div>
      <div><input type="checkbox" id="h2"><label for="h2">Reading</label></div>
      <div><input type="checkbox" id="h3"><label for="h3">Music</label></div></div></div>
  </form>`);
  const questions = questionsOf(doc);
  assert.equal(questions.length, 1);
  assert.equal(questions[0].kind, 'multi');
  assert.equal(questions[0].label, 'Hobbies');
  assert.deepEqual(
    questions[0].options.map((o) => o.label),
    ['Sports', 'Reading', 'Music']
  );
});

test('a hidden "leave blank" trap for robots is never offered as a question', () => {
  const doc = dom(`<form>
    <label for="bot">This field is for robots only. Please leave blank</label><input id="bot" name="giraffe">
    <label for="a">What went wrong?</label><textarea id="a"></textarea>
    <label for="b">What were you doing?</label><textarea id="b"></textarea>
  </form>`);
  assert.deepEqual(
    questionsOf(doc).map((q) => q.label),
    ['What went wrong?', 'What were you doing?']
  );
});

test('an unlabelled tick box is named by the sentence after it, not by a heading above the row', () => {
  const [q] = questionsOf(
    dom(
      '<form><p>Note about something else</p><div><input type="checkbox" name="c"><div>I give my consent</div></div></form>'
    )
  );
  assert.equal(q.label, 'I give my consent');
});

test('fields inside a hidden section are not asked, and a starred label means required', () => {
  const questions = questionsOf(
    dom(`<form><div style="display:none"><label>Old number <input name="old"></label></div>
      <label for="n">Name <b>*</b></label><input id="n" name="n"></form>`)
  );
  assert.deepEqual(
    questions.map((q) => [q.label, q.required]),
    [['Name', true]]
  );
});
