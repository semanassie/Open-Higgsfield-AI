const React = require('react');
const {
    AbsoluteFill,
    Sequence,
    interpolate,
    useCurrentFrame,
    useVideoConfig,
} = require('remotion');

const defaultProps = {
    version: 1,
    treatment: 'launch',
    format: { width: 1920, height: 1080, fps: 30 },
    promise: 'One clear change the viewer can see and remember.',
    beats: [
        { id: 'b1', at: 0, read: 'Name it', change: 'Product opens on the promise', hold: 1.6, effect: 'focus' },
        { id: 'b2', at: 1.6, read: 'Show the move', change: 'One interaction alters several parts', hold: 2.2, effect: 'seam' },
        { id: 'b3', at: 3.8, read: 'Prove it', change: 'Same item used a second way', hold: 2.0, effect: 'hold' },
        { id: 'b4', at: 5.8, read: 'Remember', change: 'Quiet hold on the result', hold: 1.8, effect: 'focus' },
    ],
    credits: [],
    durationInFrames: 240,
    fps: 30,
    width: 1920,
    height: 1080,
};

function FocusBeat({ read, change }) {
    const frame = useCurrentFrame();
    const blur = interpolate(frame, [0, 6, 12], [6, 2, 0], { extrapolateRight: 'clamp' });
    const shift = interpolate(frame, [0, 12], [18, 0], { extrapolateRight: 'clamp' });
    const opacity = interpolate(frame, [0, 8], [0, 1], { extrapolateRight: 'clamp' });
    return React.createElement(
        AbsoluteFill,
        {
            style: {
                backgroundColor: '#0b1220',
                color: '#f5f7fb',
                justifyContent: 'center',
                alignItems: 'center',
                padding: '10% 12%',
                opacity,
            },
        },
        React.createElement(
            'div',
            {
                style: {
                    textAlign: 'center',
                    transform: `translateY(${shift}px)`,
                    filter: `blur(${blur}px)`,
                    maxWidth: '70%',
                },
            },
            React.createElement(
                'div',
                {
                    style: {
                        fontSize: 64,
                        fontWeight: 700,
                        letterSpacing: '-0.02em',
                        lineHeight: 1.15,
                        fontFamily: 'system-ui, sans-serif',
                    },
                },
                read,
            ),
            React.createElement(
                'div',
                {
                    style: {
                        marginTop: 28,
                        fontSize: 28,
                        lineHeight: 1.35,
                        color: 'rgba(245,247,251,0.72)',
                        fontFamily: 'system-ui, sans-serif',
                    },
                },
                change,
            ),
        ),
    );
}

function SeamBeat({ read, change }) {
    const frame = useCurrentFrame();
    const open = interpolate(frame, [0, 10, 18], [0, 0.35, 1], { extrapolateRight: 'clamp' });
    const gap = interpolate(open, [0, 1], [0, 120]);
    const wordOpacity = interpolate(frame, [0, 8, 12], [1, 1, 0], { extrapolateRight: 'clamp' });
    const changeOpacity = interpolate(frame, [10, 16], [0, 1], { extrapolateRight: 'clamp' });
    return React.createElement(
        AbsoluteFill,
        {
            style: {
                backgroundColor: '#101826',
                color: '#f5f7fb',
                justifyContent: 'center',
                alignItems: 'center',
                padding: '8% 10%',
            },
        },
        React.createElement(
            'div',
            {
                style: {
                    display: 'flex',
                    width: '100%',
                    maxWidth: 1400,
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: `${gap}px`,
                    minHeight: 220,
                },
            },
            React.createElement(
                'div',
                {
                    style: {
                        flex: 1,
                        textAlign: 'right',
                        fontSize: 48,
                        fontWeight: 700,
                        opacity: wordOpacity,
                        fontFamily: 'system-ui, sans-serif',
                        transform: `translateX(${-gap * 0.15}px)`,
                    },
                },
                read,
            ),
            React.createElement(
                'div',
                {
                    style: {
                        width: 4,
                        alignSelf: 'stretch',
                        background: 'rgba(125,211,199,0.85)',
                        borderRadius: 4,
                        opacity: interpolate(frame, [0, 6], [0.2, 1], { extrapolateRight: 'clamp' }),
                    },
                },
            ),
            React.createElement(
                'div',
                {
                    style: {
                        flex: 1,
                        textAlign: 'left',
                        fontSize: 32,
                        lineHeight: 1.3,
                        color: 'rgba(245,247,251,0.88)',
                        opacity: changeOpacity,
                        fontFamily: 'system-ui, sans-serif',
                        transform: `translateX(${gap * 0.15}px)`,
                    },
                },
                change,
            ),
        ),
    );
}

function HoldBeat({ read, change }) {
    const frame = useCurrentFrame();
    const opacity = interpolate(frame, [0, 10], [0, 1], { extrapolateRight: 'clamp' });
    return React.createElement(
        AbsoluteFill,
        {
            style: {
                backgroundColor: '#071018',
                color: '#f5f7fb',
                justifyContent: 'center',
                alignItems: 'center',
                padding: '10% 14%',
                opacity,
            },
        },
        React.createElement(
            'div',
            { style: { textAlign: 'center', maxWidth: '72%' } },
            React.createElement(
                'div',
                {
                    style: {
                        fontSize: 56,
                        fontWeight: 700,
                        letterSpacing: '-0.02em',
                        fontFamily: 'system-ui, sans-serif',
                    },
                },
                read,
            ),
            React.createElement(
                'div',
                {
                    style: {
                        marginTop: 24,
                        fontSize: 26,
                        color: 'rgba(245,247,251,0.7)',
                        fontFamily: 'system-ui, sans-serif',
                    },
                },
                change,
            ),
        ),
    );
}

function PromiseBanner({ promise }) {
    return React.createElement(
        'div',
        {
            style: {
                position: 'absolute',
                top: 48,
                left: 0,
                right: 0,
                textAlign: 'center',
                fontSize: 18,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color: 'rgba(125,211,199,0.9)',
                fontFamily: 'system-ui, sans-serif',
                fontWeight: 600,
                padding: '0 10%',
            },
        },
        promise,
    );
}

function BeatSlide({ beat }) {
    const effect = beat.effect || 'hold';
    if (effect === 'seam') {
        return React.createElement(SeamBeat, { read: beat.read, change: beat.change });
    }
    if (effect === 'focus') {
        return React.createElement(FocusBeat, { read: beat.read, change: beat.change });
    }
    return React.createElement(HoldBeat, { read: beat.read, change: beat.change });
}

function Kinetic(props) {
    const { fps, durationInFrames } = useVideoConfig();
    const beats = Array.isArray(props.beats) && props.beats.length
        ? props.beats
        : defaultProps.beats;
    const promise = props.promise || defaultProps.promise;

    const sequences = beats.map((beat, index) => {
        const from = Math.max(0, Math.round((Number(beat.at) || 0) * fps));
        const holdFrames = Math.max(18, Math.round((Number(beat.hold) || 1.5) * fps));
        const remaining = durationInFrames - from;
        if (remaining <= 0) return null;
        return React.createElement(
            Sequence,
            {
                key: beat.id || `beat-${index}`,
                from,
                durationInFrames: Math.min(holdFrames, remaining),
            },
            React.createElement(BeatSlide, { beat }),
        );
    }).filter(Boolean);

    return React.createElement(
        AbsoluteFill,
        { style: { backgroundColor: '#0b1220' } },
        React.createElement(PromiseBanner, { promise }),
        sequences,
    );
}

module.exports = { Kinetic, defaultProps };
