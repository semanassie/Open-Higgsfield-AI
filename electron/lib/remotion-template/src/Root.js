const React = require('react');
const { Composition } = require('remotion');
const { Explainer, defaultProps } = require('./Explainer');
const { Kinetic, defaultProps: kineticDefaults } = require('./Kinetic');

function RemotionRoot() {
    return React.createElement(
        React.Fragment,
        null,
        React.createElement(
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
        ),
        React.createElement(
            Composition,
            {
                id: 'Kinetic',
                component: Kinetic,
                durationInFrames: kineticDefaults.durationInFrames,
                fps: kineticDefaults.fps,
                width: kineticDefaults.width,
                height: kineticDefaults.height,
                defaultProps: kineticDefaults,
                calculateMetadata: ({ props }) => ({
                    durationInFrames: props.durationInFrames || kineticDefaults.durationInFrames,
                    fps: props.fps || kineticDefaults.fps,
                    width: props.width || kineticDefaults.width,
                    height: props.height || kineticDefaults.height,
                }),
            },
        ),
    );
}

module.exports = { RemotionRoot };
