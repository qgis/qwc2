
import React from 'react';
import { connect } from 'react-redux';

import PropTypes from 'prop-types';

import { addLayer, addLayerFeatures, LayerRole, removeLayer } from '../actions/layers';
import { setCurrentTask } from '../actions/task';
import MapSelection from '../components/MapSelection';
import ResizeableWindow from '../components/ResizeableWindow';
import cursorSvg from '../resources/panoramax-cursor.svg';
import targetSvg from '../resources/target.svg';
import CoordinatesUtils from '../utils/CoordinatesUtils';
import LocaleUtils from '../utils/LocaleUtils';
import MapUtils from '../utils/MapUtils';
import Request from '../utils/Request';
import ResourceRegistry from '../utils/ResourceRegistry';

import './style/Panoramax.css';


ResourceRegistry.addResource('panoramaxCursor', cursorSvg);

/**
 * Panoramax Integration for QWC2.
 *
 */
class Panoramax extends React.Component {
    static propTypes = {
        active: PropTypes.bool,
        addLayer: PropTypes.func,
        addLayerFeatures: PropTypes.func,
        geometry: PropTypes.shape({
            initialWidth: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
            initialHeight: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
            initialX: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
            initialY: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
            initiallyDocked: PropTypes.bool,
            side: PropTypes.string
        }),
        /** Whether or not to load the layer containing the image sequences. */
        loadSequencesTiles: PropTypes.bool,
        /** URL of the Panoramax instance. */
        panoramaxInstance: PropTypes.string,
        removeLayer: PropTypes.func,
        setCurrentTask: PropTypes.func,
        theme: PropTypes.object,
        /** Mode for the image sequences layer: either WMS (Require a custom URL) or MVT(EPSG:3857 only). */
        tileMode: PropTypes.string,
        /** URL of the WMS image sequences layer. */
        wmsUrl: PropTypes.string
    };
    static defaultProps = {
        geometry: {
            initialWidth: 640,
            initialHeight: 640,
            initialX: 0,
            initialY: 0,
            initiallyDocked: false,
            side: 'left'
        },
        loadSequencesTiles: true,
        panoramaxInstance: 'api.panoramax.xyz',
        tileMode: 'mvt'
    };
    state = {
        lon: null,
        lat: null,
        queryData: null,
        selectionActive: false,
        selectionGeom: null,
        yaw: null,
        currentTooltip: '',
        viewerInitialized: false
    };
    constructor(props) {
        super(props);
        this.viewerRef = React.createRef();
    }
    componentDidMount() {
        document.addEventListener('keydown', this.handleKeyDown);
        const hadExports = typeof window.exports !== 'undefined';
        if (!hadExports) {
            window.exports = {};
        }
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/@panoramax/web-viewer@5.3.1/build/cjs/index.js';
        script.async = true;
        const removeShim = () => {
            if (!hadExports) {
                delete window.exports;
            }
        };
        script.onload = removeShim;
        script.onerror = removeShim;
        document.head.appendChild(script);
        this.panoramaxScript = script;
    }
    componentDidUpdate(prevProps, prevState) {
        if (!prevProps.active && this.props.active) {
            this.setState({ selectionActive: true });
            if (this.props.loadSequencesTiles) {
                if (this.props.tileMode === "wms" && this.props.wmsUrl) {
                    this.addRecordingsWMS();
                } else {
                    this.addRecordingsMVT();
                }
            }
        } else if (prevProps.active && !this.props.active) {
            this.cleanUp();
        } else if (this.state.selectionGeom && this.state.selectionGeom !== prevState.selectionGeom) {
            this.queryPoint(this.state.selectionGeom);
        }
        if (this.state.queryData && !this.state.viewerInitialized && (!prevState.queryData || this.state.queryData !== prevState.queryData)) {
            this.initializeViewer();
            this.setState({ viewerInitialized: true });
        }
    }
    componentWillUnmount() {
        document.removeEventListener('keydown', this.handleKeyDown);
        this.onClose();
        if (this.panoramaxScript) {
            this.panoramaxScript.remove();
            this.panoramaxScript = null;
        }
    }
    cleanUp = () => {
        this.props.removeLayer('panoramax-recordings');
        this.props.removeLayer('panoramaxselection');
        this.setState({ selectionGeom: null, queryData: null, lon: null, lat: null, selectionActive: null, yaw: null, currentTooltip: '', viewerInitialized: false });
        this.viewer = null;
    };
    onClose = () => {
        if (this.props.active) {
            this.props.setCurrentTask(null);
        }
    };
    render() {
        if (!this.props.active) {
            return null;
        }
        const { selectionGeom, queryData } = this.state;
        return (
            <>
                {selectionGeom && (
                    <ResizeableWindow
                        dockable={this.props.geometry.side}
                        icon="Panoramax"
                        initialHeight={this.props.geometry.initialHeight}
                        initialWidth={this.props.geometry.initialWidth}
                        initialX={this.props.geometry.initialX}
                        initialY={this.props.geometry.initialY}
                        initiallyDocked={this.props.geometry.initiallyDocked}
                        onClose={this.onClose}
                        splitScreenWhenDocked
                        title={LocaleUtils.tr("panoramax.title")}
                    >
                        <div className="panoramax-body">
                            {!queryData ? (
                                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', textAlign: 'center' }}>
                                    <p>{LocaleUtils.tr("panoramax.notfound")}</p>
                                </div>
                            ) : (
                                <pnx-photo-viewer
                                    currentTooltip=""
                                    endpoint={`https://${this.props.panoramaxInstance}/api`}
                                    picture={queryData.queryImage}
                                    ref={this.viewerRef}
                                    sequence={queryData.querySequence}
                                    style={{ width: '100%', height: '100%' }}
                                    widgets="false"
                                >
                                    <pnx-time-travel slot="bottom-right"/>
                                    <pnx-widget-legend ref={el => {if (el) {el.focus = "pic"; el.picture = queryData.queryImage;}}}slot="top-left"/>
                                </pnx-photo-viewer>
                            )}
                        </div>
                    </ResizeableWindow>
                )}
                <MapSelection
                    active={this.state.selectionActive}
                    cursor={`url("${targetSvg}") 1 1, default`}
                    geomType={'Point'}
                    geometry={selectionGeom}
                    geometryChanged={(geom) => this.setState({ selectionGeom: geom })}
                    styleOptions={{ fillColor: [0, 0, 0, 0], strokeColor: [0, 0, 0, 0] }}
                />
            </>
        );
    }
    initializeViewer = () => {
        const viewerElement = this.viewerRef.current;
        if (viewerElement) {
            this.viewer = viewerElement;
            this.viewer.addEventListener('psv:picture-loading', (event) => {
                this.setState(
                    {
                        lon: event.detail.lon,
                        lat: event.detail.lat
                    },
                    () => this.handlePanoramaxEvent()
                );
            });
            this.viewer.addEventListener('psv:view-rotated', (event) => {
                this.setState(
                    { yaw: event.detail.x },
                    () => this.handlePanoramaxEvent()
                );
            });
            this.viewer.addEventListener('psv:picture-loaded', (event) => {
                this.setState(
                    { yaw: event.detail.x },
                    () => this.handlePanoramaxEvent()
                );
            });
        }
    };
    handlePanoramaxEvent = () => {
        const layer = {
            id: "panoramaxselection",
            role: LayerRole.SELECTION
        };
        const feature = {
            geometry: {
                type: 'Point',
                coordinates: [this.state.lon, this.state.lat]
            },
            crs: 'EPSG:4326',
            styleName: 'image',
            styleOptions: {
                img: 'panoramaxCursor',
                rotation: MapUtils.degreesToRadians(this.state.yaw),
                anchor: [0.5, 0.5]
            }
        };
        this.props.addLayerFeatures(layer, [feature], true);
    };
    handleKeyDown = (event) => {
        if (event.key === 'Escape') {
            this.onClose();
        }
    };
    addRecordingsMVT = () => {
        const resolutions = MapUtils.getResolutionsForScales(this.props.theme.scales, this.props.theme.mapCrs);
        const layer = {
            id: 'panoramax-recordings',
            type: 'mvt',
            projection: this.props.theme.mapCrs,
            tileGridConfig: {
                origin: [0, 0],
                resolutions: resolutions
            },
            style: `https://${this.props.panoramaxInstance}/api/map/style.json`,
            role: LayerRole.USERLAYER
        };
        this.props.addLayer(layer);
    };
    addRecordingsWMS = () => {
        const layer = {
            id: 'panoramax-recordings',
            type: 'wms',
            projection: this.props.theme.mapCrs,
            url: this.props.wmsUrl,
            role: LayerRole.USERLAYER
        };
        this.props.addLayer(layer);
    };
    queryPoint = (props) => {
        const [centerX, centerY] = CoordinatesUtils.reproject(props.coordinates, this.props.theme.mapCrs, 'EPSG:4326');
        const offset = 0.001;
        const bbox = `${centerX - offset},${centerY - offset},${centerX + offset},${centerY + offset}`;
        Request.get(`https://${this.props.panoramaxInstance}/api/search?bbox=${bbox}`)
            .then(response => {
                this.setState({
                    queryData: {
                        queryImage: response.data.features[0].id,
                        querySequence: response.data.features[0].collection,
                        querySource: response.data.features[0].providers[0].name,
                        queryDate: response.data.features[0].properties.datetime
                    }
                });
                if (this.viewer) {
                    this.viewer.select(response.data.features[0].collection, response.data.features[0].id, true);
                }
            })
            .catch(() => {
                this.setState({ queryData: null });
            });
    };
}

export default connect((state) => ({
    active: state.task.id === "Panoramax" && !!state.theme.current,
    click: state.map.click,
    mapScale: state.map.scale,
    theme: state.theme.current
}), {
    addLayer: addLayer,
    addLayerFeatures: addLayerFeatures,
    removeLayer: removeLayer,
    setCurrentTask: setCurrentTask
})(Panoramax);
