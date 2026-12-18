const test = require('node:test');
const assert = require('node:assert/strict');

const {
    stubBrief,
    normalizeBrief,
    validateBrief,
    briefDurationSec,
    briefToKineticProps,
    planStillArgs,
} = require('../electron/lib/filmBrief');

test('normalizeBrief fills missing beats and clamps treatment', () => {
    const brief = normalizeBrief({
        treatment: 'LAUNCH',
        promise: '  Ship faster  ',
        beats: [{ read: 'One', change: 'A', hold: 9 }],
    });
    assert.equal(brief.treatment, 'launch');
    assert.equal(brief.promise, 'Ship faster');
    assert.equal(brief.beats.length, 3);
    assert.equal(brief.beats[0].effect, 'focus');
    assert.ok(brief.beats[0].hold <= 2.4);
    assert.equal(brief.format.width, 1920);
    assert.equal(brief.format.height, 1080);
});

test('validateBrief and kinetic props derive duration', () => {
    const props = briefToKineticProps(stubBrief());
    assert.equal(props.fps, 30);
    assert.equal(props.width, 1920);
    assert.ok(props.durationInFrames >= 240);
    assert.ok(props.durationInFrames <= 600);
    assert.ok(briefDurationSec(props) > 0);
    assert.equal(validateBrief(props).beats.length >= 3, true);
});

test('planStillArgs builds still CLI argv', () => {
    const args = planStillArgs({
        entryFile: 'src/index.js',
        compositionId: 'Kinetic',
        outPath: '/tmp/frame.png',
        propsPath: '/tmp/props.json',
        frame: 45,
    });
    assert.deepEqual(args, [
        'still',
        'src/index.js',
        'Kinetic',
        '/tmp/frame.png',
        '--frame=45',
        '--props=/tmp/props.json',
    ]);
});
