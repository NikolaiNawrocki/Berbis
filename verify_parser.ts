import { parseCSV } from './parser';

const testCases = [
    {
        input: `term,definition`,
        expected: [{ term: 'term', definition: 'definition' }]
    },
    {
        input: `"quoted term, with comma",simple definition`,
        expected: [{ term: 'quoted term, with comma', definition: 'simple definition' }]
    },
    {
        input: `simple term,"quoted definition, with comma"`,
        expected: [{ term: 'simple term', definition: 'quoted definition, with comma' }]
    },
    {
        input: `"term with ""quotes"" inside",definition`,
        expected: [{ term: 'term with "quotes" inside', definition: 'definition' }]
    }
];

console.log('Running parser tests...');
let passed = 0;

testCases.forEach((test, index) => {
    const result = parseCSV(test.input);
    const card = result?.cards[0];

    if (
        card &&
        card.term === test.expected[0].term &&
        card.definition === test.expected[0].definition
    ) {
        console.log(`Test ${index + 1}: PASSED`);
        passed++;
    } else {
        console.error(`Test ${index + 1}: FAILED`);
        console.error('Expected:', test.expected[0]);
        console.error('Actual:', card);
    }
});

console.log(`\n${passed}/${testCases.length} tests passed.`);
if (passed === testCases.length) {
    process.exit(0);
} else {
    process.exit(1);
}
