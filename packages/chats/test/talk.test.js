import assert from 'node:assert/strict';
import { test } from 'node:test';
import { builtIn } from '../src/commands/index.js';
import site from '../src/site.js';
import { parse } from '../src/slash.js';
import { answerTo, jokes, sum, topics, understand } from '../src/talk.js';

const ask = text => {
  const { command, topic } = understand(text, builtIn);
  return command ? `/${command.name}` : answerTo(text, topic, site).say;
};

test('every topic can be reached, and has something to say', () => {
  for (const topic of topics) {
    for (const words of [...(topic.only ?? []), ...(topic.has ?? [])]) {
      const found = understand(words, builtIn);
      assert.equal(found.topic, topic, `"${words}" leads to ${found.command ? `/${found.command.name}` : 'another topic'}`);
      const { say, chips } = answerTo(words, topic, site);
      assert.ok(say.length > 8 && say.length < 320, say);
      for (const [label, message] of chips) {
        assert.ok(label.length < 30);
        const typed = parse(message);
        if (typed) assert.ok(builtIn.some(c => c.name === typed.name), message);
        else assert.ok(!ask(message).includes('take one of these'), `"${message}" gets a real answer`);
      }
    }
  }
});

test('hello comes back in the same language, however it is written', () => {
  assert.match(ask('Hellooo!'), /^Hello!/);
  assert.match(ask('hey there'), /^Hey!/);
  assert.match(ask('Namaste 🙏'), /^Namaste!/);
  assert.match(ask('नमस्ते'), /^नमस्ते!/);
  assert.match(ask('¡Hola!'), /^Hola!/);
  assert.match(ask('Hello snowman'), /^Hello!/);
});

test('a wish for a command goes before small talk, and small talk before a vague guess', () => {
  assert.equal(ask('Hello, can you build a snowman?'), '/snowman');
  assert.equal(ask('make a postcard with mountains please'), '/postcard');
  assert.equal(ask('tell me a joke'), '/joke');
  assert.equal(ask('who made this?'), '/links');
  assert.match(ask('How are you?'), /cold|flaky|smiling/i);
  assert.match(ask("What's up"), /cold|flaky|smiling/i);
  assert.match(ask('Are you an AI?'), /AI|clever/);
  assert.match(ask('I love the snow'), /thank|kind/i);
});

test('it does sums', () => {
  for (const [text, value] of [['2+2', 4], ['What is 12 * (3 + 4)?', 84], ['7 x 8', 56], ['10 - 2 - 3', 5], ['2 + 3 * 4', 14], ['2^3^2', 512], ['-4 + 10 =', 6], ['1,000 / 8', 125], ['15% of 80', 12], ['0.1 + 0.2', 0.30000000000000004]]) assert.equal(sum(text), value, text);
  for (const text of ['12', '2 +', '(2 + 3', '3) + (4', 'half of 8', 'I have 2 cats and 3 dogs', '2 + + ', '24/7 snow', '1'.repeat(90) + '+1']) assert.equal(sum(text), null, text);
  assert.match(ask('what is 0.1 + 0.2'), /\*\*0\.3\.?\*\*/);
  assert.match(ask('1000 * 1000'), /1,000,000/);
  assert.match(ask('1/0'), /over the edge/);
});

test('it always says something, and not the same thing twice in a row', () => {
  let before;
  for (let i = 0; i < 40; i++) {
    const say = ask('What is the capital of France?');
    assert.match(say, /take one of these/);
    assert.notEqual(say, before);
    before = say;
  }
  for (const text of ['?', '👍', '12', 'qwertz', 'constructor', '__proto__', 'Пожалуйста']) assert.ok(ask(text).length > 8, text);
});

test('someone in trouble gets a person, not a joke', () => {
  for (const text of ['I want to die', 'i dont want to live anymore, build a snowman', "sometimes I'd rather kill myself"]) {
    const { topic } = understand(text, builtIn);
    const { say, chips, think } = answerTo(text, topic, site);
    assert.match(say, /findahelpline\.com/);
    assert.equal(chips.length, 0);
    assert.equal(think, null);
  }
});

test('no joke is there twice', () => {
  assert.equal(new Set(jokes).size, jokes.length);
  assert.ok(jokes.every(j => j.length < 160));
});
