import { parseMetadata } from './parser.js';

const testCases = [
  {
    name: "Ideal format with commas",
    input: "Autor: Juan Pérez, IG: @juan_art, X: @juan_x",
    expected: {
      author_name: "Juan Pérez",
      instagram: "@juan_art",
      twitter_x: "@juan_x"
    }
  },
  {
    name: "Alternative labels with newlines",
    input: "Por: María\nInsta: maria_art\nTwitter: maria_twt",
    expected: {
      author_name: "María",
      instagram: "maria_art",
      twitter_x: "maria_twt"
    }
  },
  {
    name: "Handles fallback (no labels)",
    input: "Here is my fanart! @maria_art @maria_x",
    expected: {
      author_name: null,
      instagram: "@maria_art",
      twitter_x: "@maria_x"
    }
  },
  {
    name: "Only Instagram handle fallback",
    input: "Testing this out @only_ig",
    expected: {
      author_name: null,
      instagram: "@only_ig",
      twitter_x: null
    }
  },
  {
    name: "Fallback default author name (no @, no URL on first line)",
    input: "Pedro Pascal\nIG: @pedro_insta\nX: @pedro_x",
    expected: {
      author_name: "Pedro Pascal",
      instagram: "@pedro_insta",
      twitter_x: "@pedro_x"
    }
  },
  {
    name: "Fallback default author name with handles inline (no labels)",
    input: "Lucas Art\nCheck me at @lucas_ig and @lucas_tw",
    expected: {
      author_name: "Lucas Art",
      instagram: "@lucas_ig",
      twitter_x: "@lucas_tw"
    }
  },
  {
    name: "First line is a URL - should not fallback to author name",
    input: "https://example.com/some-image.png\nNice art!",
    expected: {
      author_name: null,
      instagram: null,
      twitter_x: null
    }
  },
  {
    name: "First line contains @ - should not fallback to author name",
    input: "@some_artist\nCheck my profile",
    expected: {
      author_name: null,
      instagram: "@some_artist",
      twitter_x: null
    }
  },
  {
    name: "Empty / Undefined inputs",
    input: "",
    expected: {
      author_name: null,
      instagram: null,
      twitter_x: null
    }
  },
  {
    name: "Just random text that doesn't fit standard pattern",
    input: "This is just a random comment about how cool the stream is!",
    expected: {
      author_name: "This is just a random comment about how cool the stream is!",
      instagram: null,
      twitter_x: null
    }
  }
];

let failed = 0;

console.log("Running metadata parser tests...\n");

testCases.forEach((tc, idx) => {
  const result = parseMetadata(tc.input);
  
  const matches = 
    result.author_name === tc.expected.author_name &&
    result.instagram === tc.expected.instagram &&
    result.twitter_x === tc.expected.twitter_x;

  if (matches) {
    console.log(`✅ Test ${idx + 1} passed: ${tc.name}`);
  } else {
    console.error(`❌ Test ${idx + 1} FAILED: ${tc.name}`);
    console.error(`   Input:    "${tc.input.replace(/\n/g, '\\n')}"`);
    console.error(`   Expected:`, tc.expected);
    console.error(`   Got:     `, result);
    failed++;
  }
});

console.log(`\nTests finished. Failed: ${failed}/${testCases.length}`);
process.exit(failed > 0 ? 1 : 0);
