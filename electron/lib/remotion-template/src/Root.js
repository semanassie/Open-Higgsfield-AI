const React = require('react');
const { Composition } = require('remotion');
const { Explainer, defaultProps } = require('./Explainer');

function RemotionRoot() {
    return React.createElement(
        Composition,
        {
            id: 'Explainer',
            component: Explainer,
            durationInFrames: defaultProps.durationInFrames,
            fps: defaultProps.fps,
            width: defaultProps.width,
            height: defaultProps.height,
            defaultProps,
            calculateMetadata: ({ props }) => ({
                durationInFrames: props.durationInFrames || defaultProps.durationInFrames,
                fps: props.fps || defaultProps.fps,
                width: props.width || defaultProps.width,
                height: props.height || defaultProps.height,
            }),
        },
    );
}

module.exports = { RemotionRoot };
