// Words of the hidden page that tries talking with Nanban. English only. Goes away with screens/TalkTest.tsx.
export const talkTest = {
  title: 'Talk to Nanban',
  about: 'A test with two questions. Tap once, then just talk. No more tapping.',
  start: 'Talk to Nanban',
  goOn: 'Go on',
  done: "Done, that's all",
  stop: 'Stop',
  restart: 'Start again',
  lines: {
    name: "Vanakkam! I'm Nanban, your cooking friend. What should I call you?",
    ate: 'Nice to meet you! So, tell me, what did you eat today?',
    again: "Sorry, I didn't hear you. Could you say that again?",
    bye: "That's all for now. Thanks for talking to me!",
  },
  now: { quiet: '', speaking: 'Nanban is talking', opening: 'Opening the mic...', listening: "I'm listening. Just talk.", thinking: 'Thinking...' },
  heard: 'I heard:',
  silent: "Take your time. Tap Go on when you're ready.",
  noVoice: "My voice didn't play, so please read along.",
  problem: 'Problem:',
  privacy: "Your recording goes to Sarvam AI to be written down. We don't keep it.",
  times: (mic: number, answer: number) => `Mic opened in ${mic} ms. Words came back in ${answer} ms.`,
}
