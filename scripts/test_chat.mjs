#!/usr/bin/env node
// Simple test script to POST a chat payload to the AI chat endpoint
// Usage: CHAT_URL="http://localhost:3000/api/ai/chat" node scripts/test_chat.mjs "Your question"

const url = process.env.CHAT_URL || 'http://localhost:3000/api/ai/chat';
const message = process.argv.slice(2).join(' ') || 'Do you have any React developer openings?';

const payload = {
  message,
  history: [
    { sender: 'user', data: 'Hello' },
    { sender: 'ai', data: 'Hi! How can I help with your career today?' }
  ],
  jobs: [
    { id: 'job_1', title: 'Frontend Engineer (React)', company: 'Acme Corp', location: 'Remote' },
    { id: 'job_2', title: 'Fullstack Developer', company: 'Beta LLC', location: 'San Francisco' }
  ]
};

console.log('POST', url);
console.log('Payload:', JSON.stringify(payload, null, 2));

try {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const text = await res.text();
  console.log('\nHTTP', res.status, res.statusText);

  try {
    const json = JSON.parse(text);
    console.log('\nResponse JSON:', JSON.stringify(json, null, 2));
  } catch (e) {
    console.log('\nResponse Text:', text);
  }
} catch (err) {
  console.error('Request failed:', err);
  process.exitCode = 2;
}
