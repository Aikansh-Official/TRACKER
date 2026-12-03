import test from 'node:test';
import assert from 'node:assert/strict';
import { createStudyAnswerService, findStudySources } from '../server/services/studyAnswers.js';

test('study retrieval ranks relevant passages and returns stable source references', () => {
  const notes = [{ _id: 'note-1', title: 'Physics', text: 'Light moves through a vacuum.\n\nMomentum is mass multiplied by velocity.' }];
  const sources = findStudySources(notes, 'How do mass and velocity affect momentum?');
  assert.deepEqual(sources, [{ id: 1, noteId: 'note-1', title: 'Physics', excerpt: 'Momentum is mass multiplied by velocity.', paragraph: 2 }]);
  assert.deepEqual(findStudySources(notes, 'What are the notes about?'), []);
  assert.deepEqual(findStudySources(notes, 'vac'), []);
});

test('OpenAI adapter sends only selected passages, and handles provider failure', async () => {
  let payload;
  const service = createStudyAnswerService({ enabled: 'true', apiKey: 'test-only', model: 'mock-model', request: async (url, options) => {
    assert.equal(url, 'https://api.openai.com/v1/chat/completions');
    payload = JSON.parse(options.body);
    return Response.json({ choices: [{ message: { content: 'Momentum equals mass times velocity [1].' } }] });
  } });
  assert.equal(service.configured, true);
  assert.match(await service.generate('Momentum?', [{ id: 1, title: 'Physics', excerpt: 'Mass × velocity', noteId: 'private-id', paragraph: 3 }]), /\[1\]/);
  assert.equal(payload.store, false);
  assert.equal(payload.tools, undefined);
  assert.deepEqual(JSON.parse(payload.messages[1].content), { question: 'Momentum?', sources: [{ id: 1, title: 'Physics', excerpt: 'Mass × velocity' }] });
  assert.equal(createStudyAnswerService({ enabled: 'false', apiKey: 'test-only', model: 'mock-model' }).configured, false);
  const unavailable = createStudyAnswerService({ enabled: 'true', apiKey: 'test-only', model: 'mock-model', request: async () => new Response(null, { status: 503 }) });
  await assert.rejects(() => unavailable.generate('Momentum?', []), /unavailable/);
});

test('Workers AI receives bounded source evidence and rejects invented citation IDs', async () => {
  const calls = [];
  const sources = [{ id: 1, title: 'Graph search', excerpt: 'Breadth-first search uses a queue.', noteId: 'private-id', paragraph: 2 }];
  const service = createStudyAnswerService({ cloudflareModel: 'test-model', cloudflareAi: {
    async run(model, options) {
      calls.push({ model, options });
      return { response: calls.length === 1 ? 'It uses a queue [1].' : 'It uses a stack [3].' };
    },
  } });
  assert.equal(service.provider, 'Cloudflare Workers AI');
  assert.match(await service.generate('Which data structure?', sources, ['How does BFS work?']), /queue \[1\]/);
  assert.equal(calls[0].model, 'test-model');
  assert.equal(calls[0].options.max_tokens, 420);
  assert.deepEqual(JSON.parse(calls[0].options.messages[1].content), {
    question: 'Which data structure?', previousQuestions: ['How does BFS work?'],
    sources: [{ id: 1, title: 'Graph search', excerpt: 'Breadth-first search uses a queue.' }],
  });
  await assert.rejects(() => service.generate('What does it use?', sources), /citations/);
});
