const React = require('react');
const { AbsoluteFill, Sequence, interpolate, useCurrentFrame, useVideoConfig } = require('remotion');

const defaultProps = {
    version: 1,
    title: 'Open Explainer',
    cards: [
        { heading: 'Idea', body: 'Describe the topic in one short line.' },
        { heading: 'Steps', body: 'Break the story into three clear beats.' },
        { heading: 'Payoff', body: 'End with one memorable takeaway.' },
    ],
    endText: 'Thanks for watching',
    durationInFrames: 150,
    fps: 30,
    width: 1080,
    height: 1920,
};

function TitleSlide({ title }) {
    const frame = useCurrentFrame();
    const opacity = interpolate(frame, [0, 12], [0, 1], { extrapolateRight: 'clamp' });
    return React.createElement(
        AbsoluteFill,
        {
            style: {
                backgroundColor: '#0b1220',
                color: '#f5f7fb',
                justifyContent: 'center',
                alignItems: 'center',
                padding: 80,
                opacity,
            },
        },
        React.createElement(
            'div',
            {
                style: {
                    fontSize: 72,
                    fontWeight: 800,
                    textAlign: 'center',
                    lineHeight: 1.15,
                    letterSpacing: '-0.02em',
                },
            },
            title,
        ),
    );
}

function CardSlide({ card, index }) {
    const frame = useCurrentFrame();
    const y = interpolate(frame, [0, 14], [40, 0], { extrapolateRight: 'clamp' });
    const opacity = interpolate(frame, [0, 14], [0, 1], { extrapolateRight: 'clamp' });
    return React.createElement(
        AbsoluteFill,
        {
            style: {
                backgroundColor: '#101826',
                color: '#f5f7fb',
                justifyContent: 'center',
                alignItems: 'center',
                padding: 72,
                opacity,
            },
        },
        React.createElement(
            'div',
            {
                style: {
                    width: '100%',
                    borderRadius: 28,
                    border: '1px solid rgba(255,255,255,0.12)',
                    background: 'rgba(255,255,255,0.04)',
                    padding: 48,
                    transform: `translateY(${y}px)`,
                },
            },
            React.createElement(
                'div',
                {
                    style: {
                        fontSize: 22,
                        letterSpacing: '0.18em',
                        textTransform: 'uppercase',
                        color: '#7dd3c7',
                        marginBottom: 18,
                        fontWeight: 700,
                    },
                },
                `0${index + 1}`,
            ),
            React.createElement(
                'div',
                { style: { fontSize: 54, fontWeight: 800, marginBottom: 22, lineHeight: 1.1 } },
                card.heading,
            ),
            React.createElement(
                'div',
                { style: { fontSize: 32, lineHeight: 1.35, color: 'rgba(245,247,251,0.82)' } },
                card.body,
            ),
        ),
    );
}

function EndSlide({ endText }) {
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
                padding: 80,
                opacity,
            },
        },
        React.createElement(
            'div',
            {
                style: {
                    fontSize: 56,
                    fontWeight: 700,
                    textAlign: 'center',
                    lineHeight: 1.2,
                },
            },
            endText,
        ),
    );
}

function Explainer(props) {
    const { durationInFrames } = useVideoConfig();
    const cards = Array.isArray(props.cards) && props.cards.length ? props.cards : defaultProps.cards;
    const titleFrames = Math.max(24, Math.floor(durationInFrames * 0.18));
    const endFrames = Math.max(24, Math.floor(durationInFrames * 0.16));
    const middle = Math.max(1, durationInFrames - titleFrames - endFrames);
    const perCard = Math.max(18, Math.floor(middle / cards.length));

    const sequences = [
        React.createElement(
            Sequence,
            { key: 'title', from: 0, durationInFrames: titleFrames },
            React.createElement(TitleSlide, { title: props.title || defaultProps.title }),
        ),
    ];

    cards.forEach((card, index) => {
        const from = titleFrames + index * perCard;
        const remaining = durationInFrames - endFrames - from;
        if (remaining <= 0) return;
        sequences.push(
            React.createElement(
                Sequence,
                {
                    key: `card-${index}`,
                    from,
                    durationInFrames: Math.min(perCard, remaining),
                },
                React.createElement(CardSlide, { card, index }),
            ),
        );
    });

    sequences.push(
        React.createElement(
            Sequence,
            {
                key: 'end',
                from: Math.max(0, durationInFrames - endFrames),
                durationInFrames: endFrames,
            },
            React.createElement(EndSlide, { endText: props.endText || defaultProps.endText }),
        ),
    );

    return React.createElement(AbsoluteFill, null, sequences);
}

module.exports = { Explainer, defaultProps };
